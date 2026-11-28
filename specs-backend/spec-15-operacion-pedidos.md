# SPEC 15 · Operación de pedidos del equipo

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 02, 03, 04, 06, 07, 13, 14 · Cerebro: §3.3 (módulo `pedidos`), §5, §6, §7, §8 · Admin: `ambrosia-admin/CEREBRO.md` §12.1

## 1 · Objetivo

Dar al equipo todo lo que necesita para mover un pedido desde "Por preparar" hasta "Entregado":

- Lista, detalle y cambio de estado del administrador.
- Cocina con etiqueta.
- Producción del día.
- Asignación de entregas, seguimiento de los asignados y mis entregas del repartidor.
- Dashboard y contadores del menú.

Cada transición usa bloqueo optimista por `version`, guarda historial con el usuario, deja auditoría y publica `pedido.estado_cambiado` en el outbox (la SPEC 13 crea la notificación al cliente).

## 2 · Alcance

**Entra** (módulo `pedidos`)

| Grupo | Endpoints |
|---|---|
| Pedidos (admin) | `GET /admin/pedidos`, `GET /admin/pedidos/{id}`, `PATCH /admin/pedidos/{id}/estado`, `GET /admin/pedidos/contadores-por-estado` |
| Cocina | `GET /admin/cocina/pedidos`, `POST /admin/cocina/pedidos/{id}/empezar`, `POST /admin/cocina/pedidos/{id}/listo`, `GET /admin/cocina/pedidos/{id}/etiqueta` |
| Producción | `GET /admin/produccion` |
| Entregas (admin) | `GET /admin/entregas/listos`, `POST /admin/entregas/{id}/entrega-directa`, `POST /admin/entregas/{id}/asignar`, `GET /admin/entregas/asignados` |
| Repartidor | `GET /admin/mis-entregas`, `POST /admin/mis-entregas/{id}/entregado` |
| Resumen | `GET /admin/dashboard`, `GET /admin/contadores` |

**No entra**

- `GET /admin/repartidores`: SPEC 06 (lo consume la pantalla de entregas; aquí solo se cita).
- Confirmar o rechazar pagos: SPEC 14.
- Creación del pedido y notificaciones: SPEC 13.
- Retroceder un estado por error: no existe en v1 (pendiente del dueño).
- "Cobrar" en efectivo del diseño y "promedio de kcal" del dashboard: no se implementan.

## 3 · Modelo de datos

Tablas de la SPEC 03, sin migración nueva:

| Tabla | Uso |
|---|---|
| `pedidos` | Lee todo lo del DTO. Escribe `estado`, `listo_en_cocina_en`, `listo_en_cocina_por_id`, `repartidor_id`, `asignado_en`, `entregado_en`, `version`, `actualizado_en` |
| `pedidos_componentes` | Gramos del plato, carbohidrato, bebida (ml) y ensalada; agregación de producción |
| `pedidos_historial_estados` | Una fila por cambio de estado con `usuario_equipo_id` |
| `auditoria` | Una fila por acción del equipo |
| `eventos_outbox` | `pedido.estado_cambiado` |

Índices que usa (SPEC 03 §6):

| Índice | Consulta |
|---|---|
| `pedidos (dia, numero DESC)` | `GET /admin/pedidos` del día, del más nuevo al más antiguo |
| `pedidos (dia, estado, estado_pago)` | Cocina, listos, producción, dashboard, contadores por etapa, `porPreparar` y `listos` |
| `pedidos_pagos_pendientes_idx` | Contador `pagosPorConfirmar` de cualquier día |
| `pedidos (repartidor_id, dia, estado)` | Mis entregas y pedidos asignados |
| `pedidos_componentes (pedido_id, orden)` | Componentes de cada pedido y el `JOIN` de producción |
| `pedidos_historial_estados (pedido_id, en)` | `historialEstados` del detalle |

`asignado_en` y `entregado_en` son columnas del pedido (se escriben en la transición), así que `PedidoAsignadoDto` no lee el historial.

## 4 · Dominio (`pedidos/domain`)

### 4.1 Etapa (`services/calcular-etapa.ts`)

Copia de `ambrosia-admin/src/mock-server/reglas/estados-pedido.ts` y de `CEREBRO.md` del admin §12.1. La etapa **no se guarda**.

| Etapa | Condición | Predicado SQL equivalente |
|---|---|---|
| `pago_por_confirmar` | `recibido` + pago `por_confirmar` | `estado = 'recibido' AND estado_pago = 'por_confirmar'` |
| `pago_rechazado` | `recibido` + pago `rechazado` | `estado = 'recibido' AND estado_pago = 'rechazado'` |
| `por_preparar` | `recibido` + pago `confirmado` | `estado = 'recibido' AND estado_pago = 'confirmado'` |
| `en_cocina` | `en_cocina` sin `listoEnCocinaEn` | `estado = 'en_cocina' AND listo_en_cocina_en IS NULL` |
| `listo_para_entregar` | `en_cocina` con `listoEnCocinaEn` (delivery) o `listo_para_recoger` (recojo) | `(estado = 'en_cocina' AND listo_en_cocina_en IS NOT NULL) OR estado = 'listo_para_recoger'` |
| `en_camino` | `en_camino` | `estado = 'en_camino'` |
| `entregado` | `entregado` | `estado = 'entregado'` |

`ETAPAS_PEDIDO` tiene este orden fijo y es el orden de `porEtapa` y `porEstado`. `etapas-sql.ts` (en `infrastructure/persistence`) arma el `Prisma.sql` de cada predicado y la expresión `CASE` para agrupar; una prueba verifica que coincide con `calcularEtapa` en las 7 combinaciones.

### 4.2 Transiciones (`services/transiciones-pedido.ts`)

`siguientesEstados({ estado, tipoEntrega, estadoPago })` (copia del mock):

| Estado actual | Destinos por `PATCH /estado` |
|---|---|
| `recibido` | `en_cocina` solo si `estadoPago = confirmado` |
| `en_cocina` | `listo_para_recoger` solo si `tipoEntrega = recojo` |
| `listo_para_recoger` | `entregado` |
| `en_camino` | `entregado` |
| `entregado` | ninguno |

`en_cocina → en_camino` del delivery **no** se hace por `PATCH`: solo por `asignar` (necesita repartidor).

### 4.3 Métodos del agregado `Pedido`

Cada método recibe `actor` (`{ id, rol }`) y `ahora`, agrega al historial cuando cambia el estado y registra `pedido.estado_cambiado`.

| Método | Precondición | Efecto | Error si no se cumple |
|---|---|---|---|
| `cambiarEstado(destino)` | `puedeCambiarA` | `estado = destino`; si `entregado`, `entregadoEn = ahora` | 409 `TRANSICION_INVALIDA` `El pedido no puede pasar a ese estado desde el actual.` |
| `empezarCocina()` | `estado = recibido` | `estado = en_cocina` | 409 `TRANSICION_INVALIDA` `El pedido ya empezó a prepararse.` |
| `marcarListo()` | `estado = en_cocina` y sin `listoEnCocinaEn` | Recojo: `estado = listo_para_recoger` (con historial y evento). Delivery: `listoEnCocinaEn = ahora`, `listoEnCocinaPorId = actor.id`, **sin** cambio de estado, sin historial y sin evento | 409 `TRANSICION_INVALIDA` `El pedido no está en preparación.` |
| `entregarDirectamente()` | etapa `listo_para_entregar` y pago `confirmado` | `estado = entregado`, `entregadoEn = ahora` | 409 `CONFLICTO` `El pedido ya no está listo para entregar.` |
| `asignarRepartidor(repartidor)` | etapa `listo_para_entregar` y pago `confirmado`; luego `direccion ≠ null` | `estado = en_camino`, `repartidorId`, `asignadoEn = ahora` | 409 `CONFLICTO` `El pedido ya no está listo para entregar.` · 422 `REGLA_NEGOCIO` `El pedido no tiene dirección de entrega.` |
| `marcarEntregadoPorRepartidor()` | `repartidorId = actor.id` (si no, el caso de uso responde 404); `estado = en_camino` | `estado = entregado`, `entregadoEn = ahora` | 409 `TRANSICION_INVALIDA` `El pedido no está en camino.` |

### 4.4 Visibilidad en cocina (`services/visible-en-cocina.ts`)

`visibleEnCocina(pedido, hoy)`: `dia = hoy`, `estadoPago = confirmado` y etapa en `por_preparar`, `en_cocina` o `listo_para_entregar`. Si no se cumple, empezar, listo y etiqueta responden 404 `NO_ENCONTRADO` `El pedido no está en la cocina.` (textual del mock).

El mock no revisa el día; el backend sí, como pedía el contrato anterior del admin ("de otro día → 404").

### 4.5 Errores comunes

| Clase | `codigo` | HTTP | Mensaje |
|---|---|---|---|
| `PedidoNoEncontrado` | `NO_ENCONTRADO` | 404 | `El pedido no existe.` |
| `NoEstaEnCocina` | `NO_ENCONTRADO` | 404 | `El pedido no está en la cocina.` |
| `RepartidorNoDisponible` | `REGLA_NEGOCIO` | 422 | `El repartidor no existe o no está activo.` con `campos.repartidorId = "Elige un repartidor activo."` |
| `PedidoCambiado` | `CONFLICTO` | 409 | `El pedido cambió mientras lo actualizabas. Vuelve a intentarlo.` (nuevo; ver §7.3) |

### 4.6 Evento

`pedido.estado_cambiado` (`agregado = "pedido"`): `datos = { pedidoId, clienteId, codigo, estado, tipoEntrega }`. Se emite en `en_cocina`, `en_camino`, `listo_para_recoger` y `entregado`.

### 4.7 Servicios del resumen

**`etiquetaFranja(inicio, fin)`** (de la SPEC 13): `12:30 – 1:00`.

**`ordenarFranjas(etiquetas)`** (copia de `calculos/resumen-dia.ts`):
- `"Inmediata"` va primero.
- El resto se ordena por minutos de la primera hora. Las horas menores que 8 suman 12 (`1:00` = 13:00).
- Una etiqueta que no empieza con `H:mm` va al final.

**`platosMasPedidos(conteos)`**: mayor cantidad primero; si empatan, por nombre (`localeCompare("es")`); máximo 4.

## 5 · Casos de uso (`pedidos/application/use-cases`)

### 5.1 Lecturas

| Caso de uso | Entrada | Pasos | Errores |
|---|---|---|---|
| `ListarPedidosAdminUseCase` | `{ dia?, estado? (etapa), q?, pagina, tamano }` | 1) `dia` por defecto hoy. 2) Si hay `q`: `normalizarClave(q)`; ids de clientes con `consultaClientes.idsPorNombre(q, 500)`. Filtro = `codigo ILIKE %q%` **o** `cliente_id IN (ids)`. 3) En paralelo: `count` y página (`ORDER BY numero DESC`) con componentes e historial. 4) Una consulta para contactos de los clientes de la página y otra para nombres de repartidores | 422 |
| `ObtenerPedidoAdminUseCase` | `id` | Lectura completa + contacto del cliente (teléfono descifrado) + nombre del repartidor | 404 |
| `ContarPedidosPorEtapaUseCase` | `{ dia? }` | Una consulta `GROUP BY` sobre la expresión `CASE` de etapa (§7.4). Completa las 7 etapas con 0 | 422 |
| `ListarPedidosCocinaUseCase` | `{ franja? }` | Hoy, pago confirmado, etapa en cocina, `franja_etiqueta = franja` si viene, `ORDER BY creado_en ASC`. Nombres de clientes en una consulta | 422 |
| `ObtenerEtiquetaUseCase` | `id` | Lectura + `visibleEnCocina` | 404, 422 |
| `ObtenerProduccionUseCase` | `{ dia?, tipo?, pagina, tamano }` | En paralelo: indicadores, total de grupos y página de grupos (§7.5) | 422 |
| `ListarPedidosListosUseCase` | — | Hoy, pago confirmado, etapa `listo_para_entregar`, `ORDER BY creado_en ASC`. Nombres en una consulta | — |
| `ListarPedidosAsignadosUseCase` | `{ dia?, repartidorId?, pagina, tamano }` | En paralelo: página (`ORDER BY asignado_en DESC`), totales `enCamino`/`entregados` (con filtro de repartidor), conteo por repartidor (sin filtro) y la lista de repartidores (`consultaEquipo.repartidores({ incluirIds })`) | 422 |
| `ListarMisEntregasUseCase` | `actor`, `{ dia?, pagina, tamano }` | `repartidor_id = actor.id`. En paralelo: conteos (`en_camino`, `entregado`) y página de `en_camino` (`ORDER BY creado_en ASC`). Contactos en una consulta | 422 |
| `ObtenerResumenDiaUseCase` | `actor`, `{ dia? }` | `Promise.all` de 5 lecturas (§7.6) | 422 |
| `ObtenerContadoresUseCase` | `actor` | Por rol (§6.6) | — |

### 5.2 Transiciones

Todas siguen el mismo esqueleto:

1. Validar `id` (422) y cuerpo.
2. Leer el pedido con `version` (404 si no existe).
3. Revisar la propiedad o visibilidad: cocina → `visibleEnCocina`; repartidor → `repartidorId = actor.id`, si no 404 `El pedido no existe.`.
4. Llamar al método del agregado (errores de §4.3).
5. Transacción: `UPDATE` condicional por `version` (§7.3), `INSERT` historial si cambió el estado, auditoría y outbox.
6. Devolver el DTO del endpoint.

| Caso de uso | Roles | Método del agregado | Acción de auditoría | Salida |
|---|---|---|---|---|
| `CambiarEstadoPedidoUseCase` | administrador | `cambiarEstado(destino)` | `pedido.estado_cambiado` | `PedidoAdminDto` |
| `EmpezarCocinaUseCase` | administrador, cocinero | `empezarCocina()` | `pedido.cocina_empezada` | `PedidoCocinaDto` |
| `MarcarListoCocinaUseCase` | administrador, cocinero | `marcarListo()` | `pedido.listo_en_cocina` | `PedidoCocinaDto` |
| `EntregarDirectamenteUseCase` | administrador | `entregarDirectamente()` | `pedido.entrega_directa` | `EntregaResueltaDto` |
| `AsignarRepartidorUseCase` | administrador | `asignarRepartidor(repartidor)` | `pedido.repartidor_asignado` (con `repartidorId`) | `EntregaResueltaDto` |
| `MarcarEntregadoUseCase` | repartidor | `marcarEntregadoPorRepartidor()` | `pedido.entregado_por_repartidor` | `EntregaResueltaDto` |

Orden de `AsignarRepartidorUseCase` (igual que el mock):
1. Validar cuerpo `{ repartidorId }` (422).
2. Pedido (404).
3. Listo (409).
4. `consultaEquipo.obtenerRepartidorActivo(repartidorId, tx)` (dentro de la transacción, con `FOR SHARE`, SPEC 06 §5.6) → `null` → 422 `RepartidorNoDisponible`.
5. Sin dirección → 422.

## 6 · Endpoints

### 6.1 Tabla

| Método | Ruta | Roles | Entrada | Salida |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/pedidos` | administrador | `?dia=&estado=&q=&pagina=&tamano=` | `200 PaginaDto<PedidoAdminDto>` |
| `GET` | `/api/v1/admin/pedidos/{id}` | administrador | — | `200 PedidoAdminDto` |
| `PATCH` | `/api/v1/admin/pedidos/{id}/estado` | administrador | `{ estado }` | `200 PedidoAdminDto` |
| `GET` | `/api/v1/admin/pedidos/contadores-por-estado` | administrador | `?dia=` | `200 ContadoresPorEtapaDto` |
| `GET` | `/api/v1/admin/cocina/pedidos` | administrador, cocinero | `?franja=` | `200 PedidoCocinaDto[]` |
| `POST` | `/api/v1/admin/cocina/pedidos/{id}/empezar` | administrador, cocinero | — | `200 PedidoCocinaDto` |
| `POST` | `/api/v1/admin/cocina/pedidos/{id}/listo` | administrador, cocinero | — | `200 PedidoCocinaDto` |
| `GET` | `/api/v1/admin/cocina/pedidos/{id}/etiqueta` | administrador, cocinero | — | `200 EtiquetaDto` |
| `GET` | `/api/v1/admin/produccion` | administrador, cocinero | `?dia=&tipo=&pagina=&tamano=` | `200 ProduccionDelDiaDto` |
| `GET` | `/api/v1/admin/entregas/listos` | administrador | — | `200 PedidoListoDto[]` |
| `POST` | `/api/v1/admin/entregas/{id}/entrega-directa` | administrador | — | `200 EntregaResueltaDto` |
| `POST` | `/api/v1/admin/entregas/{id}/asignar` | administrador | `{ repartidorId }` | `200 EntregaResueltaDto` |
| `GET` | `/api/v1/admin/entregas/asignados` | administrador | `?dia=&repartidorId=&pagina=&tamano=` | `200 PedidosAsignadosDto` |
| `GET` | `/api/v1/admin/mis-entregas` | repartidor | `?dia=&pagina=&tamano=` | `200 MisEntregasDto` |
| `POST` | `/api/v1/admin/mis-entregas/{id}/entregado` | repartidor | — | `200 EntregaResueltaDto` |
| `GET` | `/api/v1/admin/dashboard` | administrador | `?dia=` | `200 ResumenDiaDto` |
| `GET` | `/api/v1/admin/contadores` | administrador, cocinero, repartidor | — | `200 ContadoresDto` |

Los roles que no figuran reciben 403 `SIN_PERMISO`. Las mutaciones exigen `X-CSRF-Token`. Todas las respuestas llevan `Cache-Control: no-store`.

### 6.2 Tipos comunes de entrada

| Parámetro | Regla | Mensaje de `campos` |
|---|---|---|
| `id`, `repartidorId` | `^[a-z0-9-]{1,64}$` | `Identificador inválido.` |
| `dia` | `YYYY-MM-DD` de un día que existe; por defecto hoy en Lima (`Reloj`) | `Usa el formato AAAA-MM-DD.` |
| `pagina` | entero ≥ 1, por defecto 1 | `Página inválida.` |
| `tamano` | entero 1–50, por defecto 10 | `Usa un tamaño entre 1 y 50.` |
| `estado` (lista) | una de las 7 **etapas** | `Etapa inválida.` |
| `estado` (`PATCH`) | uno de los 5 estados del pedido | `Estado inválido.` |
| `q` | recortado, ≤ 80 | `Máximo 80 caracteres.` |
| `franja` | recortada, 1–40 (texto exacto de `franja`) | `Franja inválida.` |
| `tipo` | `plato`, `carbohidrato`, `ensalada` o `bebida` | `Tipo inválido.` |

### 6.3 DTO de pedidos (de `ambrosia-admin/src/api/pedidos-admin.contrato.ts`; cambios marcados)

```ts
type ItemPorcionDto = { nombre: string; gramos: number };

type PedidoAdminDto = {
  id: string;
  codigo: string;
  dia: string;
  creadoEn: string;
  cliente: { id: string; nombre: string; telefono: string | null };
  alergias: string[];
  nota: string | null;
  plato: {
    nombre: string;
    gramos: number;
    carbohidrato: ItemPorcionDto;
    bebida: ItemPorcionDto | null;
    ensalada: ItemPorcionDto | null;
    cubiertos: boolean;
    extras: string[];
  };
  tipoEntrega: "delivery" | "recojo";
  franja: string;
  direccion: string | null;
  referencia: string | null;
  repartidor: { id: string; nombre: string } | null;
  pago: {
    metodo: { id: string; nombre: string };
    montoCentimos: number;
    estado: "por_confirmar" | "confirmado" | "rechazado";
  };
  estado: "recibido" | "en_cocina" | "en_camino" | "listo_para_recoger" | "entregado";
  listoEnCocinaEn: string | null;
  totalCentimos: number;
  historialEstados: { estado: string; en: string; usuarioId: string | null }[];
};

type ContadoresPorEtapaDto = {
  dia: string;
  total: number;
  porEtapa: { etapa: EtapaPedidoDto; cantidad: number }[];
};

type CambiarEstadoPedidoDto = { estado: EstadoPedidoDto };
```

| Campo | Límites | Origen y mapeo |
|---|---|---|
| `codigo` | `^AM-\d{4,}$` | `pedidos.codigo` |
| `cliente.nombre` | 2–80 | `ConsultaClientes.contactos` |
| `cliente.telefono` | **cambio**: `^\+?\d{6,15}$` **o `null`** | Teléfono descifrado con prefijo `+51` (`987000001` → `+51987000001`); `null` si el cliente no tiene teléfono o fue anonimizado |
| `alergias` | ≤ 30, cada una 1–60 | `pedidos.alergias` |
| `nota` | ≤ 300 o `null` | `pedidos.nota` |
| `plato.nombre`, `plato.gramos` | 1–80 · 0–5000 | Componente `menu` (en el admin se llama `plato`) |
| `plato.carbohidrato` | `{ nombre, gramos }` | Componente `carbohidrato` |
| `plato.bebida` | `{ nombre, gramos }` (**mililitros**) o `null` | Componente `bebida` |
| `plato.ensalada` | `{ nombre, gramos }` o `null` | Componente `ensalada` |
| `plato.cubiertos` | booleano | `pedidos.cubiertos` |
| `plato.extras` | ≤ 10, cada uno 1–60 | Siempre `[]` en v1 (el catálogo no tiene extras) |
| `franja` | 1–40 | `pedidos.franja_etiqueta` (`Inmediata` o `12:30 – 1:00`) |
| `direccion` | ≤ 200 o `null` | `direccion` y, si hay `dpto_piso`, `"<direccion> · <dptoPiso>"`; `null` en recojo |
| `referencia` | ≤ 200 o `null` | `referencia` (vacía → `null`) |
| `repartidor` | `{ id, nombre }` o `null` | `repartidor_id` + `ConsultaEquipo.nombres` |
| `pago.metodo` | **cambio**: `{ id, nombre }` | `metodo_pago_id`, `metodo_pago_nombre` |
| `pago.montoCentimos`, `totalCentimos` | enteros ≥ 0 | `total_centimos` |
| `listoEnCocinaEn` | ISO o `null` | `listo_en_cocina_en` |
| `historialEstados` | ≤ 20, orden por `en` | `pedidos_historial_estados` (`usuario_equipo_id` → `usuarioId`) |

La captura **no** viaja en `PedidoAdminDto` (se pide con `GET /admin/pagos/{id}/captura`, SPEC 14).

### 6.4 DTO de cocina y producción

```ts
type PedidoCocinaDto = {
  id: string;
  codigo: string;
  franja: string;
  tipoEntrega: "delivery" | "recojo";
  cliente: string;
  alergias: string[];
  nota: string | null;
  plato: ItemPorcionDto;
  carbohidrato: ItemPorcionDto;
  bebida: ItemPorcionDto | null;
  ensalada: ItemPorcionDto | null;
  cubiertos: boolean;
  etapa: "por_preparar" | "en_cocina" | "listo_para_entregar";
};

type EtiquetaDto = PedidoCocinaDto & {
  direccion: string | null;
  referencia: string | null;
};

type ProduccionDelDiaDto = {
  dia: string;
  porcionesAPreparar: number;
  porcionesPreparadas: number;
  componentes: PaginaDto<{
    tipo: "plato" | "carbohidrato" | "ensalada" | "bebida";
    nombre: string;
    porciones: number;
    gramosTotales: number;
    gramosPendientes: number;
  }>;
};
```

- **Cocina**: ninguna respuesta trae montos, método de pago ni teléfono. `cliente` es solo el nombre (2–80).
- **Producción**: `tipo = plato` corresponde al componente `menu` de la base. En las bebidas, `gramosTotales` y `gramosPendientes` son mililitros.

### 6.5 DTO de entregas

```ts
type PedidoListoDto = {
  id: string; codigo: string; franja: string; tipoEntrega: "delivery" | "recojo";
  cliente: string; plato: string;
  direccion: string | null; referencia: string | null; nota: string | null;
};

type AsignarRepartidorDto = { repartidorId: string };

type EntregaResueltaDto = { id: string; codigo: string; estado: "en_camino" | "entregado" };

type PedidoAsignadoDto = {
  id: string; codigo: string; franja: string; cliente: string; plato: string;
  direccion: string | null;
  repartidor: { id: string; nombre: string };
  estado: "en_camino" | "entregado";
  asignadoEn: string;
  entregadoEn: string | null;
};

type PedidosAsignadosDto = {
  dia: string;
  enCamino: number;
  entregados: number;
  repartidores: { id: string; nombre: string; enCamino: number; entregados: number }[];
  pedidos: PaginaDto<PedidoAsignadoDto>;
};

type MisEntregasDto = {
  dia: string;
  porEntregar: number;
  entregadosHoy: number;
  entregas: PaginaDto<{
    id: string; codigo: string; estado: "en_camino";
    cliente: { nombre: string; telefono: string | null };
    plato: string;
    direccion: string | null; referencia: string | null;
  }>;
};
```

| Campo | Regla |
|---|---|
| `plato` (string) | `pedidos.plato_nombre` (1–80) |
| `asignadoEn` | `pedidos.asignado_en` |
| `entregadoEn` | `pedidos.entregado_en` si `estado = entregado`; si no, `null` |
| `repartidores` | ≤ 100. Activos + inactivos con pedidos ese día, por nombre; conteos sin el filtro `repartidorId` |
| `enCamino`, `entregados` | Del día completo, con el filtro `repartidorId` si viene |
| `MisEntregasDto.entregas` | Solo `en_camino` del repartidor de la sesión; `porEntregar` y `entregadosHoy` son del día completo, no de la página |
| `cliente.telefono` (mis entregas) | **Cambio**: `^\+?\d{6,15}$` o `null`. Solo se envía al repartidor asignado y solo porque el pedido está `en_camino` (la lista no tiene otros estados) |

### 6.6 DTO del dashboard y contadores

```ts
type ContadoresDto = {
  pagosPorConfirmar?: number;
  porPreparar?: number;
  listos?: number;
};

type ResumenDiaDto = {
  dia: string;
  pedidos: number;
  entregados: number;
  ventasCentimos: number;
  pagosPorConfirmar: number;
  porEstado: { estado: EtapaPedidoDto; cantidad: number }[];
  porFranja: { franja: string; cantidad: number }[];
  platosMasPedidos: { plato: string; cantidad: number }[];
  contadores: ContadoresDto;
};
```

| Campo | Regla |
|---|---|
| `pedidos` | Pedidos del `dia` |
| `entregados` | Con `estado = entregado` |
| `ventasCentimos` | Suma de `total_centimos` con `estado_pago = confirmado` (no incluye por confirmar ni rechazados) |
| `pagosPorConfirmar` | Etapa `pago_por_confirmar` **del día** |
| `porEstado` | Las 7 etapas en orden, siempre, con 0 si no hay |
| `porFranja` | ≤ 30. `"Inmediata"` + franjas **activas** (etiqueta `etiquetaFranja`) con 0 si nadie pidió + cualquier otra etiqueta con pedidos; ordenadas con `ordenarFranjas` |
| `platosMasPedidos` | ≤ 4, `cantidad ≥ 1`, por cantidad y luego por nombre |
| `contadores` | Los del administrador (abajo) |

**Contadores por rol** (`GET /admin/contadores`):

| Rol | Respuesta |
|---|---|
| `administrador` | `pagosPorConfirmar`: todos los pagos pendientes **de cualquier día** (índice parcial). `porPreparar`: etapa `por_preparar` de **hoy**. `listos`: etapa `listo_para_entregar` de **hoy** |
| `cocinero` | `{ porPreparar }` |
| `repartidor` | `{}` |

En el dashboard, `contadores` siempre usa **hoy**, aunque `dia` sea otro (igual que el mock).

### 6.7 Errores por endpoint

| Endpoint | 404 | 409 | 422 |
|---|---|---|---|
| `GET /admin/pedidos` | — | — | `VALIDACION` (dia, estado, q, paginación) |
| `GET /admin/pedidos/{id}` | `El pedido no existe.` | — | id |
| `PATCH /admin/pedidos/{id}/estado` | `El pedido no existe.` | `TRANSICION_INVALIDA` `El pedido no puede pasar a ese estado desde el actual.` · `CONFLICTO` `PedidoCambiado` | id, estado |
| `GET .../contadores-por-estado` | — | — | dia |
| `GET /admin/cocina/pedidos` | — | — | franja |
| `POST .../empezar` | `El pedido no existe.` · `El pedido no está en la cocina.` | `TRANSICION_INVALIDA` `El pedido ya empezó a prepararse.` · `PedidoCambiado` | id |
| `POST .../listo` | Igual | `TRANSICION_INVALIDA` `El pedido no está en preparación.` · `PedidoCambiado` | id |
| `GET .../etiqueta` | Igual | — | id |
| `GET /admin/produccion` | — | — | dia, tipo, paginación |
| `POST .../entrega-directa` | `El pedido no existe.` | `CONFLICTO` `El pedido ya no está listo para entregar.` | id |
| `POST .../asignar` | `El pedido no existe.` | `CONFLICTO` `El pedido ya no está listo para entregar.` | `VALIDACION` (id, repartidorId) · `REGLA_NEGOCIO` `El repartidor no existe o no está activo.` (`campos.repartidorId`) · `REGLA_NEGOCIO` `El pedido no tiene dirección de entrega.` |
| `GET /admin/entregas/asignados` | — | — | dia, repartidorId, paginación. Un `repartidorId` válido sin pedidos devuelve `items: []` |
| `GET /admin/mis-entregas` | — | — | dia, paginación |
| `POST /admin/mis-entregas/{id}/entregado` | `El pedido no existe.` (inexistente, sin repartidor o de otro repartidor) | `TRANSICION_INVALIDA` `El pedido no está en camino.` | id |
| `GET /admin/dashboard` | — | — | dia |

Todos devuelven además 401 `NO_AUTENTICADO`/`TOKEN_VENCIDO` sin sesión, 403 `SIN_PERMISO` con otro rol y 403 `CSRF_INVALIDO` en mutaciones sin token. El orden es siempre 401 → 403 → 422 → 404/409/422.

## 7 · Infraestructura

### 7.1 Puertos de otros módulos

| Puerto | Módulo | Métodos |
|---|---|---|
| `ConsultaClientes` (`CONSULTA_CLIENTES`) | `clientes` | `nombres(ids) → Map<id, nombre>`; `contactos(ids) → Map<id, { nombre, telefono: string \| null }>` (descifra con `CifradorPii`, formato `+51NNNNNNNNN`); `idsPorNombre(texto, limite) → string[]` (`nombre_clave LIKE %texto%`) |
| `ConsultaEquipo` (`CONSULTA_EQUIPO`) | `equipo` | `obtenerRepartidorActivo(id, tx?) → { id, nombre } \| null`; `nombres(ids) → Map<id, nombre>`; `repartidores({ incluirIds }) → { id, nombre }[]` (activos + los `incluirIds` aunque estén inactivos, por nombre) |
| `ConsultaConfiguracion` (`CONSULTA_CONFIGURACION`) | `configuracion` | `franjasActivas() → { id, etiqueta, inicio, fin }[]` (con caché `config:`) |

Así el módulo `pedidos` no lee las tablas `clientes` ni `usuarios_equipo`. Cada lista hace como máximo **una** consulta por puerto, con todos los ids de la página.

### 7.2 Repositorios

**`PrismaPedidosAdminRepository`** (`pedidos/infrastructure/persistence/prisma-pedidos-admin.repository.ts`)

```ts
const SELECT_PEDIDO_ADMIN = {
  id: true, codigo: true, dia: true, creadoEn: true, clienteId: true,
  alergias: true, nota: true, cubiertos: true, tipoEntrega: true, franjaEtiqueta: true,
  direccion: true, referencia: true, dptoPiso: true, repartidorId: true,
  metodoPagoId: true, metodoPagoNombre: true, totalCentimos: true, estadoPago: true,
  estado: true, listoEnCocinaEn: true, version: true,
  componentes: { orderBy: { orden: "asc" }, select: { tipo: true, nombre: true, cantidad: true } },
  historial: { orderBy: { en: "asc" }, select: { estado: true, en: true, usuarioEquipoId: true } },
} as const;

const SELECT_PEDIDO_COCINA = {
  id: true, codigo: true, franjaEtiqueta: true, tipoEntrega: true, clienteId: true,
  alergias: true, nota: true, cubiertos: true, estado: true, estadoPago: true,
  listoEnCocinaEn: true, dia: true, version: true, direccion: true, referencia: true, dptoPiso: true,
  componentes: { orderBy: { orden: "asc" }, select: { tipo: true, nombre: true, cantidad: true } },
} as const;

const SELECT_PEDIDO_LISTO = {
  id: true, codigo: true, franjaEtiqueta: true, tipoEntrega: true, clienteId: true,
  platoNombre: true, direccion: true, referencia: true, dptoPiso: true, nota: true,
} as const;

const SELECT_ASIGNADO = {
  id: true, codigo: true, franjaEtiqueta: true, clienteId: true, platoNombre: true,
  direccion: true, dptoPiso: true, repartidorId: true, estado: true, asignadoEn: true, entregadoEn: true,
} as const;

const SELECT_MI_ENTREGA = {
  id: true, codigo: true, clienteId: true, platoNombre: true,
  direccion: true, dptoPiso: true, referencia: true,
} as const;

const SELECT_TRANSICION = {
  id: true, codigo: true, clienteId: true, dia: true, estado: true, estadoPago: true,
  tipoEntrega: true, listoEnCocinaEn: true, repartidorId: true, direccion: true, version: true,
} as const;
```

| Consulta | `where` | Orden |
|---|---|---|
| Lista admin | `{ dia, ...predicadoEtapa(estado), OR: [{ codigo: { contains: q, mode: "insensitive" } }, { clienteId: { in: ids } }] }` | `numero desc` |
| Cocina | `{ dia: hoy, estadoPago: "confirmado", OR: [{ estado: "recibido" }, { estado: "en_cocina" }, { estado: "listo_para_recoger" }], franjaEtiqueta? }` | `creadoEn asc` |
| Listos | `{ dia: hoy, estadoPago: "confirmado", OR: [{ estado: "en_cocina", listoEnCocinaEn: { not: null } }, { estado: "listo_para_recoger" }] }` | `creadoEn asc` |
| Asignados | `{ dia, repartidorId: repartidorId ?? { not: null }, estado: { in: ["en_camino", "entregado"] } }` | `asignadoEn desc` |
| Mis entregas | `{ dia, repartidorId: actor.id, estado: "en_camino" }` | `creadoEn asc` |

**Conteos con `GROUP BY`**

- Asignados: `groupBy({ by: ["repartidorId", "estado"], where: { dia, repartidorId: { not: null }, estado: { in: [...] } }, _count: true })`. Una sola consulta alimenta `repartidores[].enCamino/entregados` y, filtrando en memoria por `repartidorId`, `enCamino`/`entregados`.
- Mis entregas: `groupBy({ by: ["estado"], where: { dia, repartidorId: actor.id, estado: { in: ["en_camino", "entregado"] } } })`.

Con `relationJoins`, cada lectura de lista con componentes e historial es **una** consulta.

### 7.3 Escritura con bloqueo optimista

Dentro de `UnidadDeTrabajo`:

```ts
const resultado = await tx.pedido.updateMany({
  where: { id, version },
  data: { ...cambios, version: { increment: 1 } },
});
```

- Si `resultado.count = 0`:
  1. Se relee el pedido y se vuelve a ejecutar el método del agregado **una vez**.
  2. Si el dominio ahora lo rechaza, se devuelve ese error (por ejemplo, `El pedido ya empezó a prepararse.`).
  3. Si lo permite y el segundo `updateMany` también da 0 → 409 `CONFLICTO` `El pedido cambió mientras lo actualizabas. Vuelve a intentarlo.`.
- Si cambió el estado, en la misma `tx`:
  - `pedidoHistorialEstado.create({ id, pedidoId, estado, en: ahora, usuarioEquipoId: actor.id })`.
  - `registroAuditoria.registrar({ actorId, actorRol, accion, recurso: "pedido", recursoId: id, datos: { desde, hacia, codigo } }, tx)`.
  - `outbox.agregar([pedido.estado_cambiado], tx)`.
- En el "listo" de un delivery: solo `updateMany` (`listoEnCocinaEn`, `listoEnCocinaPorId`) + auditoría `pedido.listo_en_cocina`. Sin historial ni evento.

Los pagos (SPEC 14) también incrementan `version`, así que una confirmación concurrente obliga a releer.

### 7.4 Contadores por etapa (una consulta)

```sql
SELECT etapa, COUNT(*)::int AS cantidad
FROM (
  SELECT CASE
    WHEN estado = 'recibido' AND estado_pago = 'por_confirmar' THEN 'pago_por_confirmar'
    WHEN estado = 'recibido' AND estado_pago = 'rechazado' THEN 'pago_rechazado'
    WHEN estado = 'recibido' AND estado_pago = 'confirmado' THEN 'por_preparar'
    WHEN estado = 'en_cocina' AND listo_en_cocina_en IS NULL THEN 'en_cocina'
    WHEN estado = 'en_cocina' OR estado = 'listo_para_recoger' THEN 'listo_para_entregar'
    WHEN estado = 'en_camino' THEN 'en_camino'
    ELSE 'entregado'
  END AS etapa
  FROM pedidos
  WHERE dia = ${dia}::date
) t
GROUP BY etapa;
```

`total` = suma de las cantidades. El caso de uso completa las etapas ausentes con 0 y respeta el orden de `ETAPAS_PEDIDO`. La misma expresión `CASE` vive en `etapas-sql.ts` y la reutilizan el dashboard y los contadores.

### 7.5 Producción (agregación en SQL)

Indicadores:

```sql
SELECT
  COUNT(*)::int AS por_preparar_total,
  COUNT(*) FILTER (
    WHERE (estado = 'en_cocina' AND listo_en_cocina_en IS NOT NULL)
       OR estado IN ('listo_para_recoger', 'en_camino', 'entregado')
  )::int AS preparadas
FROM pedidos
WHERE dia = ${dia}::date AND estado_pago = 'confirmado';
```

Grupos (página) con `$queryRaw` y fragmentos `Prisma.sql` (el filtro de tipo solo se agrega si viene `tipo`; `plato` se traduce a `menu`):

```sql
SELECT
  CASE c.tipo::text WHEN 'menu' THEN 'plato' ELSE c.tipo::text END AS tipo,
  c.nombre,
  COUNT(*)::int AS porciones,
  SUM(c.cantidad)::int AS gramos_totales,
  SUM(c.cantidad) FILTER (
    WHERE p.estado = 'recibido' OR (p.estado = 'en_cocina' AND p.listo_en_cocina_en IS NULL)
  )::int AS gramos_pendientes
FROM pedidos_componentes c
JOIN pedidos p ON p.id = c.pedido_id
WHERE p.dia = ${dia}::date
  AND p.estado_pago = 'confirmado'
  ${filtroTipo}
GROUP BY c.tipo, c.nombre
ORDER BY
  CASE c.tipo::text WHEN 'menu' THEN 1 WHEN 'carbohidrato' THEN 2 WHEN 'ensalada' THEN 3 ELSE 4 END,
  c.nombre COLLATE "es-x-icu"
LIMIT ${tamano} OFFSET ${(pagina - 1) * tamano};
```

- `gramos_pendientes` se devuelve con `COALESCE(..., 0)`.
- El total de grupos sale de `SELECT COUNT(*)::int FROM (SELECT 1 FROM ... GROUP BY c.tipo, c.nombre) g` con el mismo `WHERE`.
- Las tres consultas van en `Promise.all`.
- `porcionesAPreparar = por_preparar_total`; `porcionesPreparadas = preparadas`; los indicadores **no** dependen de `tipo`.
- Si la imagen de Postgres no trae ICU, se usa la colación por defecto de la base (`es_PE.UTF-8`) y se anota en la SPEC 18.

### 7.6 Dashboard (`Promise.all`)

| # | Consulta |
|---|---|
| 1 | Métricas del día: `SELECT COUNT(*), COUNT(*) FILTER (WHERE estado = 'entregado'), COALESCE(SUM(total_centimos) FILTER (WHERE estado_pago = 'confirmado'), 0)` con `WHERE dia = $dia` |
| 2 | Etapas del día (§7.4) → `porEstado` y `pagosPorConfirmar` |
| 3 | Por franja: `groupBy({ by: ["franjaEtiqueta"], where: { dia }, _count: true })` |
| 4 | Top platos: `SELECT plato_nombre, COUNT(*)::int FROM pedidos WHERE dia = $dia GROUP BY plato_nombre ORDER BY 2 DESC, plato_nombre COLLATE "es-x-icu" LIMIT 4` |
| 5 | Contadores del administrador (§7.7) |
| 6 | `consultaConfiguracion.franjasActivas()` (caché) |

Después, `porFranja` se arma en memoria: etiquetas = `"Inmediata"` + activas + las del `groupBy`, sin repetir, ordenadas con `ordenarFranjas`, cada una con su cantidad o 0.

### 7.7 Contadores del menú

- `pagosPorConfirmar` = `count({ where: { estado: "recibido", estadoPago: "por_confirmar" } })`, con el índice parcial, de cualquier día.
- `porPreparar` y `listos` = una consulta `COUNT(*) FILTER (...)` con `WHERE dia = hoy`.
- El administrador hace las dos en `Promise.all`; el cocinero solo la segunda, devolviendo `porPreparar`; el repartidor no consulta la base.

### 7.8 Controladores y presentadores

| Archivo | Rutas |
|---|---|
| `pedidos/infrastructure/http/pedidos-admin.controller.ts` | `/admin/pedidos*` |
| `pedidos/infrastructure/http/cocina.controller.ts` | `/admin/cocina/pedidos*` |
| `pedidos/infrastructure/http/produccion.controller.ts` | `/admin/produccion` |
| `pedidos/infrastructure/http/entregas.controller.ts` | `/admin/entregas/*` |
| `pedidos/infrastructure/http/mis-entregas.controller.ts` | `/admin/mis-entregas*` |
| `pedidos/infrastructure/http/dashboard.controller.ts` | `/admin/dashboard`, `/admin/contadores` |
| `pedidos/infrastructure/http/pedidos-admin.presenter.ts` | Fila + mapas de nombres/contactos → DTO; `menu` → `plato`; `direccion · dptoPiso`; `metodo { id, nombre }` |

La ruta literal `contadores-por-estado` se registra antes de `:id` para que no la capture el parámetro.

### 7.9 Caché

Ninguna sobre pedidos (cambian cada pocos segundos y las pantallas consultan cada 15 s). Solo se usa la caché de configuración de la SPEC 07 para las franjas activas.

## 8 · Rendimiento

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 03 | Sin llamadas duplicadas | `ResumenDiaDto.contadores`: `/dashboard` no pide `/admin/contadores` aparte | e2e: el DTO trae `contadores` |
| 05 | Paginación | Lista admin, producción, asignados y mis entregas paginados (≤ 50). Cocina y listos no se paginan porque son solo del día y el contrato es un arreglo, pero llevan un **techo de 200 filas** (`take: 200`, orden por franja y `numero`). Con más pedidos activos el arreglo se corta y la respuesta trae la cabecera `X-Lista-Truncada: true`; la SPEC 18 mide el tamaño con la semilla de volumen (unas 440 filas al día, de las que menos de 200 están activas a la vez en cocina) | `tamano=51` → 422 |
| 08 | Sin N+1 | `select` anidado con `relationJoins` + una consulta por puerto con los ids de la página | Prueba de integración que cuenta consultas: lista admin de 10 = 4 (count, página, contactos, nombres de repartidores); cocina = 2; mis entregas = 3 |
| 16 | Paralelo | `Promise.all` en dashboard (6), producción (3), asignados (4), lista (count + página) | Traza OTel con tramos solapados |
| 17 | Índices | Tabla §3 | `EXPLAIN ANALYZE` con 100 000 pedidos en la SPEC 18: cocina, producción y dashboard usan `pedidos (dia, estado, estado_pago)`; mis entregas `pedidos (repartidor_id, dia, estado)` |
| 24 | Columnas necesarias | Un `select` por DTO (§7.2); producción y dashboard agregan en SQL y no traen filas | Revisión de código |

## 9 · Seguridad

- **Roles** exactos de §6.1 con `@Roles(...)`. El cocinero no ve pagos, montos ni teléfonos; el repartidor solo ve sus pedidos.
- **Anti-IDOR**: `POST /admin/mis-entregas/{id}/entregado` con un pedido ajeno, sin repartidor o inexistente → 404 (no revela pedidos). `repartidorId` del caso de uso sale de la sesión, nunca del cuerpo.
- **Teléfono** (Ley N.° 29733): se descifra solo para el detalle del administrador y para el repartidor asignado mientras el pedido va `en_camino`. Nunca en cocina, listos, asignados, producción ni dashboard. La web arma `tel:` solo si cumple `^\+?\d{6,15}$`.
- **Datos de salud**: las alergias van a la cocina y al administrador; no al repartidor.
- **Auditoría**: cada acción de §5.2 deja una fila en `auditoria` con actor, rol y `desde`/`hacia`, en la misma transacción.
- **Concurrencia**: bloqueo optimista por `version`; nunca se pisa un cambio de otra persona.
- **Validación**: query y cuerpo con class-validator; `q` se normaliza y se pasa como parámetro (nunca concatenado).

## 10 · Uso en las webs

### 10.1 `ambrosia-admin` (conexión real en la SPEC 20)

| Módulo | Archivo:línea | Texto del `// TODO:` | Endpoint |
|---|---|---|---|
| pedidos | `src/modulos/pedidos/infraestructura/fabrica-repositorio-pedidos.ts:6` | "devolver crearRepositorioPedidosHttp() (GET y PATCH /admin/pedidos..., specs-backend/admin/BACKEND.md §8) cuando USAR_MOCKS sea false (SPEC 20)." | Todos `/admin/pedidos*` |
| | `src/modulos/pedidos/infraestructura/mocks/repositorio-pedidos-mock.ts:15` | "GET /admin/pedidos?dia=&estado=&q=&pagina=&tamano= (specs-backend/admin/BACKEND.md §8)." | `GET /admin/pedidos` |
| | `repositorio-pedidos-mock.ts:29` | "GET /admin/pedidos/{id} (specs-backend/admin/BACKEND.md §8)." | `GET /admin/pedidos/{id}` |
| | `repositorio-pedidos-mock.ts:34` | "GET /admin/pedidos/contadores-por-estado?dia= (specs-backend/admin/BACKEND.md §8)." | contadores por etapa |
| cocina | `src/modulos/cocina/infraestructura/fabrica-repositorio-cocina.ts:6` | "devolver crearRepositorioCocinaHttp() (GET y POST /admin/cocina/pedidos..., specs-backend/admin/BACKEND.md §10) cuando USAR_MOCKS sea false (SPEC 20)." | cocina |
| | `src/modulos/cocina/infraestructura/mocks/repositorio-cocina-mock.ts:14` | "GET /admin/cocina/pedidos?franja= (specs-backend/admin/BACKEND.md §10)." | lista |
| | `repositorio-cocina-mock.ts:19` | "POST /admin/cocina/pedidos/{id}/empezar (specs-backend/admin/BACKEND.md §10)." | empezar |
| | `repositorio-cocina-mock.ts:24` | "POST /admin/cocina/pedidos/{id}/listo (specs-backend/admin/BACKEND.md §10)." | listo |
| | `repositorio-cocina-mock.ts:29` | "GET /admin/cocina/pedidos/{id}/etiqueta (specs-backend/admin/BACKEND.md §10)." | etiqueta |
| produccion | `src/modulos/produccion/infraestructura/fabrica-repositorio-produccion.ts:6` | "devolver crearRepositorioProduccionHttp() (GET /admin/produccion, specs-backend/admin/BACKEND.md §11) cuando USAR_MOCKS sea false (SPEC 20)." | producción |
| | `src/modulos/produccion/infraestructura/mocks/repositorio-produccion-mock.ts:15` | "GET /admin/produccion?dia=&tipo=&pagina=&tamano= (specs-backend/admin/BACKEND.md §11)." | producción |
| entregas | `src/modulos/entregas/infraestructura/fabrica-repositorio-entregas.ts:6` | "devolver crearRepositorioEntregasHttp() (GET y POST /admin/entregas..., specs-backend/admin/BACKEND.md §12) cuando USAR_MOCKS sea false (SPEC 20)." | entregas admin |
| | `src/modulos/entregas/infraestructura/fabrica-repositorio-mis-entregas.ts:6` | "devolver crearRepositorioMisEntregasHttp() (GET y POST /admin/mis-entregas..., specs-backend/admin/BACKEND.md §12) cuando USAR_MOCKS sea false (SPEC 20)." | repartidor |
| | `src/modulos/entregas/infraestructura/mocks/repositorio-entregas-mock.ts:14` | "GET /admin/entregas/listos (specs-backend/admin/BACKEND.md §12)." | listos |
| | `repositorio-entregas-mock.ts:19` | "GET /admin/repartidores?activos=true (specs-backend/admin/BACKEND.md §12)." | **SPEC 06** |
| | `repositorio-entregas-mock.ts:26` | "POST /admin/entregas/{id}/entrega-directa (specs-backend/admin/BACKEND.md §12)." | entrega directa |
| | `repositorio-entregas-mock.ts:33` | "POST /admin/entregas/{id}/asignar { repartidorId } (specs-backend/admin/BACKEND.md §12)." | asignar |
| | `src/modulos/entregas/infraestructura/mocks/repositorio-mis-entregas-mock.ts:15` | "GET /admin/mis-entregas?dia=&pagina=&tamano= (specs-backend/admin/BACKEND.md §12)." | mis entregas |
| | `repositorio-mis-entregas-mock.ts:24` | "POST /admin/mis-entregas/{id}/entregado (specs-backend/admin/BACKEND.md §12)." | entregado |
| seguimiento-entregas | `src/modulos/seguimiento-entregas/infraestructura/fabrica-repositorio-pedidos-asignados.ts:6` | "devolver crearRepositorioPedidosAsignadosHttp() (GET /admin/entregas/asignados, specs-backend/admin/BACKEND.md §15) cuando USAR_MOCKS sea false (SPEC 20)." | asignados |
| | `src/modulos/seguimiento-entregas/infraestructura/mocks/repositorio-pedidos-asignados-mock.ts:15` | "GET /admin/entregas/asignados?dia=&repartidorId=&pagina=&tamano= (specs-backend/admin/BACKEND.md §15)." | asignados |
| dashboard | `src/modulos/dashboard/infraestructura/fabrica-repositorio-dashboard.ts:6` | "devolver crearRepositorioDashboardHttp() (GET /admin/dashboard y /admin/contadores, specs-backend/admin/BACKEND.md §13) cuando USAR_MOCKS sea false (SPEC 20)." | dashboard y contadores |
| | `src/modulos/dashboard/infraestructura/mocks/repositorio-dashboard-mock.ts:14` | "GET /admin/dashboard?dia= (specs-backend/admin/BACKEND.md §13)." | dashboard |
| | `repositorio-dashboard-mock.ts:19` | "GET /admin/contadores (specs-backend/admin/BACKEND.md §13)." | contadores |
| semilla | `src/mock-server/seeds/pedidos.ts:380` | "reemplazar por GET /admin/pedidos del backend (specs-backend/admin/BACKEND.md §8); estos pedidos los crea la web del cliente." | Se borra con el `mock-server`; los 14 pedidos de hoy salen de la semilla del backend (SPEC 03 §7.2) |

### 10.2 Cambios de contrato en `ambrosia-admin`

| Archivo | Cambio |
|---|---|
| `src/api/pedidos-admin.contrato.ts` | `esquemaPagoPedidoDto.metodo` → `{ id, nombre }` (igual que la SPEC 14); `esquemaClientePedidoDto.telefono` → `esquemaTelefonoDto.nullable()` |
| `src/api/entregas.contrato.ts` | `esquemaEntregaRepartidorDto.cliente.telefono` → `esquemaTelefonoDto.nullable()` |
| Pantallas de detalle y mis entregas | Sin teléfono (`null`) no se muestra el enlace `tel:` |
| `plato.extras` | Llega siempre `[]`; la fila "Extras" del detalle queda oculta |

### 10.3 `ambrosia-frontend`

Sin consumo directo. Cada transición publica `pedido.estado_cambiado`: el cliente lo ve en `GET /me/pedidos/activo` (sondeo de 15 s) y en sus notificaciones (SPEC 13). Para el cliente, un delivery con `listoEnCocinaEn` sigue "en cocina" hasta `en_camino`.

## 11 · Pruebas

### 11.1 Unitarias

**`calcularEtapa`**: las 7 filas de §4.1 más `recibido` + `rechazado` → `pago_rechazado`. `etapas-sql.ts` genera para cada etapa un predicado que, evaluado sobre las mismas 8 combinaciones en una base de prueba, coincide con `calcularEtapa`.

**`siguientesEstados`**

| Entrada | Esperado |
|---|---|
| `recibido` + `por_confirmar` | `[]` |
| `recibido` + `confirmado` | `["en_cocina"]` |
| `en_cocina` + delivery | `[]` |
| `en_cocina` + recojo | `["listo_para_recoger"]` |
| `en_camino` | `["entregado"]` |
| `entregado` | `[]` |

**Métodos del agregado**

- `marcarListo` delivery → `estado` sigue `en_cocina`, `listoEnCocinaEn` fijado, 0 eventos.
- `marcarListo` recojo → `listo_para_recoger`, 1 evento.
- Segundo `marcarListo` → `El pedido no está en preparación.`.
- `asignarRepartidor` a un recojo sin dirección → 422 `El pedido no tiene dirección de entrega.`.

**`ordenarFranjas`**: `["1:00 – 1:30", "Inmediata", "12:30 – 1:00", "12:00 – 12:30"]` → `["Inmediata", "12:00 – 12:30", "12:30 – 1:00", "1:00 – 1:30"]`.

**`platosMasPedidos`**: `{ "Seco de pollo": 3, "Pescado a la plancha": 1, "Lomo saltado": 1 }` → Seco 3, Lomo saltado 1, Pescado a la plancha 1.

**Casos de uso con fakes**

- `EmpezarCocinaUseCase` con el fake devolviendo 0 filas en el primer `updateMany` y el pedido ya `en_cocina` al releer → 409 `El pedido ya empezó a prepararse.`.
- `MarcarEntregadoUseCase` de otro repartidor → 404 `El pedido no existe.`.

### 11.2 Integración (Testcontainers)

**Fijación F1** (día 2026-11-27, `RelojFijo` 12:00 Lima, franjas activas `12:00-12:30`, `12:30-13:00`, `13:00-13:30`, `13:30-14:00`):

| Pedido | Estado / pago | Franja | Plato | Total | Componentes |
|---|---|---|---|---|---|
| P1 | recibido / por_confirmar | `12:00 – 12:30` | Seco de pollo | 2900 | Seco 300 g, Arroz blanco 200 g |
| P2 | recibido / confirmado | `12:00 – 12:30` | Seco de pollo | 3100 | Seco de pollo 300 g, Arroz blanco 200 g, Chicha morada con stevia 250 ml |
| P3 | en_cocina + `listo_en_cocina_en` (delivery) / confirmado | `Inmediata` | Lomo saltado | 3500 | Lomo saltado 280 g, Arroz blanco 180 g, Ensalada mediana 150 g |
| P4 | entregado / confirmado | `1:00 – 1:30` | Seco de pollo | 2500 | Seco de pollo 320 g, Camote sancochado 150 g |
| P5 | recibido / rechazado | `12:30 – 1:00` | Pescado a la plancha | 3000 | Pescado 250 g, Quinua cocida 150 g |

**Resultados esperados**

- `contadores-por-estado` → `total 5`; `pago_por_confirmar 1`, `pago_rechazado 1`, `por_preparar 1`, `en_cocina 0`, `listo_para_entregar 1`, `en_camino 0`, `entregado 1`.
- `dashboard` → `pedidos 5`, `entregados 1`, `ventasCentimos 9100`, `pagosPorConfirmar 1`, `porFranja = [Inmediata 1, 12:00 – 12:30 2, 12:30 – 1:00 1, 1:00 – 1:30 1, 1:30 – 2:00 0]`, `platosMasPedidos = [Seco de pollo 3, Lomo saltado 1, Pescado a la plancha 1]`, `contadores = { pagosPorConfirmar: 1, porPreparar: 1, listos: 1 }`.
- `produccion` → `porcionesAPreparar 3`, `porcionesPreparadas 2`, `componentes.total 6`, en este orden:

| tipo | nombre | porciones | gramosTotales | gramosPendientes |
|---|---|---|---|---|
| plato | Lomo saltado | 1 | 280 | 0 |
| plato | Seco de pollo | 2 | 620 | 300 |
| carbohidrato | Arroz blanco | 2 | 380 | 200 |
| carbohidrato | Camote sancochado | 1 | 150 | 0 |
| ensalada | Ensalada mediana | 1 | 150 | 0 |
| bebida | Chicha morada con stevia | 1 | 250 | 250 |

- `produccion?tipo=plato` → 2 ítems; los indicadores siguen siendo 3 y 2.
- `cocina` → P2 (`por_preparar`) y P3 (`listo_para_entregar`), por `creado_en`. `?franja=Inmediata` → solo P3.
- `entregas/listos` → solo P3.
- **Concurrencia**: dos `EmpezarCocinaUseCase` simultáneos sobre P2 → uno 200 y otro 409 `TRANSICION_INVALIDA`; 1 fila de historial, 1 evento, `version = 1`.
- **Conteo de consultas**: lista admin con 5 pedidos = 4 consultas; producción = 3; dashboard = 5 a la base (la configuración sale de caché).

### 11.3 E2E (semilla demo de la SPEC 03 §7.2)

Hoy hay 15 pedidos: los 14 de otros clientes + `AM-1024` de Carlos en cocina.

1. Administrador `GET /admin/pedidos/contadores-por-estado` → `total 15`; `pago_por_confirmar 3`, `pago_rechazado 1`, `por_preparar 2`, `en_cocina 3`, `listo_para_entregar 2`, `en_camino 2`, `entregado 2`.
2. `GET /admin/contadores`:
   - administrador → `{ pagosPorConfirmar: 3, porPreparar: 2, listos: 2 }`;
   - cocinero → `{ porPreparar: 2 }`;
   - repartidor → `{}`.
3. `GET /admin/pedidos?estado=en_cocina&q=carlos` → contiene `AM-1024`; `?q=am-1024` → 1 ítem; `?estado=xyz` → 422.
4. Cocinero: `POST /admin/cocina/pedidos/{porPreparar}/empezar` → 200 `etapa = "en_cocina"`; el cliente recibe `Tu pedido está en cocina`.
5. Cocinero: `listo` de un delivery → `etapa = "listo_para_entregar"`, `GET /me/pedidos/activo` del cliente sigue `en_cocina`; `listo` de un recojo → el cliente ve `listo_para_recoger` y `Tu pedido está listo`.
6. Cocinero: `GET /admin/pagos/pendientes` → 403; `GET /admin/cocina/pedidos` no trae `totalCentimos` ni `telefono`.
7. Administrador: `POST /admin/entregas/{id}/asignar` con `repartidor1` → 200 `en_camino`; con un usuario inactivo → 422 `campos.repartidorId`; repetir con el mismo pedido → 409 `El pedido ya no está listo para entregar.`.
8. Repartidor 1: `GET /admin/mis-entregas` → incluye el asignado con `cliente.telefono` `+51...`; `POST .../entregado` → 200; el mismo id con la sesión de repartidor 2 → 404.
9. `GET /admin/entregas/asignados?repartidorId=<repartidor1>` → `pedidos.items` solo de Pedro Silva; `repartidores` trae a los 3 repartidores con sus conteos.
10. `PATCH /admin/pedidos/{entregado}/estado` `{ "estado": "en_cocina" }` → 409 `TRANSICION_INVALIDA`.
11. Sin `X-CSRF-Token` en `empezar` → 403 `CSRF_INVALIDO`.

## 12 · Criterios de aceptación

1. La etapa se calcula igual en el dominio y en SQL (prueba de §11.1), nunca se guarda y la lista filtra por etapa.
2. Solo se permiten las transiciones de §4.2–§4.3, con los mensajes textuales del mock.
3. Cada transición usa `UPDATE ... WHERE version = $v`, guarda historial con `usuario_equipo_id`, auditoría y `pedido.estado_cambiado` en la misma transacción. El "listo" del delivery no cambia el estado ni emite evento.
4. La cocina solo ve pedidos de hoy con pago confirmado y nunca recibe datos de pago ni teléfono.
5. La producción se agrega en SQL con `GROUP BY` sobre `pedidos_componentes JOIN pedidos`, paginada, y el filtro `tipo` no cambia los indicadores.
6. El repartidor solo ve y entrega sus pedidos; un pedido ajeno responde 404; el teléfono solo aparece en sus pedidos en camino.
7. El dashboard trae `contadores` y se resuelve con lecturas en paralelo; `porFranja` empieza con `Inmediata` e incluye las franjas activas con 0.
8. `GET /admin/contadores` devuelve solo las claves del rol.
9. Ninguna lista hace una consulta por fila (pruebas de conteo de §11.2).
10. `pnpm verificar`, integración y e2e en verde; cobertura ≥ 90 % en `domain` y `application` de `pedidos`.

## 13 · Supuestos y pendientes

- Los métodos de `ConsultaClientes`, `ConsultaEquipo` y `ConsultaConfiguracion` de §7.1 están definidos en las SPEC 09 §7.5, 06 §5.6 y 07 §7.4 y en la tabla única de la SPEC 02 §5.1.
- `cliente.telefono` pasa a ser `nullable` en los contratos del admin, porque la columna es opcional (clientes anonimizados o antiguos).
- `direccion` del admin concatena `dptoPiso` con `" · "` para que la cocina y el repartidor lo vean.
- `plato.extras` siempre `[]` en v1.
- El `PATCH /estado` a `listo_para_recoger` no llena `listo_en_cocina_en` (igual que el mock).
- Asignar delivery a un pedido de recojo siempre falla con `El pedido no tiene dirección de entrega.`, porque el pedido de recojo no copia la dirección (SPEC 13).
- El reintento automático ante `version` distinta es de una sola vez; después responde 409 `El pedido cambió mientras lo actualizabas. Vuelve a intentarlo.` (mensaje nuevo).
- Pendiente del dueño: si el cocinero puede retroceder un estado por error (hoy no).
