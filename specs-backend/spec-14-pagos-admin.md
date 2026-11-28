# SPEC 14 · Pagos del admin

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 02, 03, 04, 13 · Cerebro: §3.3 (módulo `pagos`), §5, §6, §7, §8

## 1 · Objetivo

Que el administrador revise los pagos manuales (Yape, Plin, transferencia), vea la captura con una URL firmada de corta duración y confirme o rechace cada pago sin pisar el trabajo de otro administrador. Cada resolución queda auditada y avisa al cliente por el outbox (notificación de la SPEC 13).

Al terminar esta spec funcionan los cinco endpoints de `/api/v1/admin/pagos/*` que usa `ambrosia-admin/src/modulos/pagos`.

## 2 · Alcance

**Entra** (módulo `pagos`)

- `GET /admin/pagos/pendientes`
- `GET /admin/pagos/{pedidoId}/captura`
- `POST /admin/pagos/{pedidoId}/confirmar`
- `POST /admin/pagos/{pedidoId}/rechazar`
- `GET /admin/pagos/confirmados`
- Eventos `pago.confirmado` y `pago.rechazado` en el outbox.

**No entra**

- Crear el pedido con su comprobante y el reenvío de la captura por el cliente: SPEC 13.
- Las notificaciones que generan los eventos: SPEC 13 (módulo `notificaciones`).
- Contadores del menú (`pagosPorConfirmar`) y dashboard: SPEC 15.
- Efectivo o pasarela: no existen. Todos los pagos se confirman a mano.
- Número de operación: no existe (decisión del 25-nov-2026).

## 3 · Modelo de datos

Tablas de la SPEC 03, sin migración nueva:

| Tabla | Columnas que usa |
|---|---|
| `pedidos` | **No la lee directo**: lo hace el puerto `ConsultaPagosDePedidos` del módulo `pedidos` (§7.2). Campos: `id`, `codigo`, `numero`, `cliente_id`, `dia`, `estado`, `estado_pago`, `plato_nombre`, `total_centimos`, `metodo_pago_id`, `metodo_pago_nombre`, `comprobante_archivo_id`, `creado_en`. **No escribe**: `estado_pago`, `pago_resuelto_por_id`, `pago_resuelto_en`, `motivo_rechazo` y `version` los cambia `ComandosPedidos.resolverPago` del módulo `pedidos` (SPEC 13 §7.2) |
| `comprobantes_pago` | Último comprobante del pedido (`pedido_id`, `subido_en DESC`), también por `ConsultaPagosDePedidos` |
| `archivos` | Por el puerto público de `archivos`: `clave` y `estado` del comprobante |
| `auditoria` | Una fila por confirmación o rechazo |
| `eventos_outbox` | `pago.confirmado`, `pago.rechazado` |

Índices (SPEC 03 §6):

| Índice | Consulta |
|---|---|
| `pedidos_pagos_pendientes_idx` (parcial, `creado_en`, `WHERE estado = 'recibido' AND estado_pago = 'por_confirmar'`) | Lista y total de pendientes, de cualquier día, del más antiguo al más nuevo |
| `pedidos (dia, estado, estado_pago)` | `GET /admin/pagos/confirmados?dia=` |
| `comprobantes_pago (pedido_id, subido_en DESC)` | Captura más reciente |

Propiedad de tablas: `pedidos` y `comprobantes_pago` son del módulo `pedidos` (SPEC 13 §3). `pagos` no tiene repositorio Prisma: **lee** con `ConsultaPagosDePedidos` y **escribe** con `ComandosPedidos` dentro de su transacción, y publica los eventos `pago.*`. Toda escritura incrementa `version`.

## 4 · Dominio (`pagos/domain`)

**Regla `estaPendiente({ estado, estadoPago })`** (`services/estado-pago.ts`): `estado = recibido` y `estadoPago = por_confirmar`.

**Objeto de valor `MotivoRechazo`** (`value-objects/motivo-rechazo.vo.ts`): texto recortado de 0 a 200 caracteres, sin `<`, `>` ni caracteres de control. Vacío → `null`.

**Errores**

| Clase | `codigo` | HTTP | Mensaje |
|---|---|---|---|
| `PedidoNoEncontrado` | `NO_ENCONTRADO` | 404 | `El pedido no existe.` |
| `PagoYaResuelto` | `CONFLICTO` | 409 | `El pago ya fue resuelto por otra persona.` (textual del mock) |
| `SinCapturaPorRevisar` | `NO_ENCONTRADO` | 404 | `El pago no tiene captura por revisar.` (textual del mock) |
| `CapturaEnProceso` | `NO_ENCONTRADO` | 404 | `La captura aún se está procesando. Intenta en unos segundos.` (nuevo) |

**Eventos**

| Tipo | `agregado` | `datos` |
|---|---|---|
| `pago.confirmado` | `pedido` | `{ pedidoId, clienteId, codigo }` |
| `pago.rechazado` | `pedido` | `{ pedidoId, clienteId, codigo, motivo: string \| null }` |

Etapa resultante (se calcula, no se guarda; SPEC 15 §4):

- Confirmar → etapa `por_preparar` y el pedido aparece en cocina.
- Rechazar → el pedido sigue `recibido`, etapa `pago_rechazado`, hasta que el cliente reenvía la captura (SPEC 13) y vuelve a `pago_por_confirmar`.

## 5 · Casos de uso (`pagos/application/use-cases`)

| Caso de uso | Entrada | Pasos | Eventos | Errores |
|---|---|---|---|---|
| `ListarPagosPendientesUseCase` | `{ pagina, tamano }` | En paralelo: `COUNT(*)` y página de pendientes (`ORDER BY creado_en ASC, id ASC`, `skip`/`take`). Luego, una sola consulta `consultaClientes.nombres(ids)` para los nombres | — | 422 paginación |
| `ObtenerCapturaUseCase` | `pedidoId` | 1) Lee `{ estado, estadoPago, comprobanteArchivoId }`; no existe → 404 `SinCapturaPorRevisar`. 2) `!estaPendiente` o sin comprobante → 404 `SinCapturaPorRevisar`. 3) Último comprobante (`comprobantes_pago` por `subido_en DESC`; debe coincidir con `comprobante_archivo_id`). 4) `consultaArchivos.obtener(archivoId)`; si `estado = pendiente` → 404 `CapturaEnProceso`. 5) `consultaArchivos.urlFirmada(archivoId, ARCHIVOS_FIRMA_SEGUNDOS)` | — | 404, 422 |
| `ConfirmarPagoUseCase` | `actor`, `pedidoId` | 1) Lee `{ id, codigo, clienteId, estado, estadoPago }`; no existe → 404. 2) `!estaPendiente` → 409. 3) Transacción: `comandosPedidos.resolverPago({ pedidoId, resultado: "confirmado", actorId: actor.id }, tx)` (`UPDATE` condicional de §7.2); `ya_resuelto` → 409 `PagoYaResuelto`; `no_encontrado` → 404. Auditoría `pago.confirmado`. Outbox | `pago.confirmado` | 404, 409 |
| `RechazarPagoUseCase` | `actor`, `pedidoId`, `motivo?` | Igual que confirmar, con `resultado: "rechazado"` y `motivo = MotivoRechazo` | `pago.rechazado` | 404, 409, 422 |
| `ListarPagosConfirmadosUseCase` | `{ dia?, pagina, tamano }` | `dia` por defecto `reloj.hoyLima()`. En paralelo `COUNT(*)` y página con `WHERE dia = $dia AND estado_pago = 'confirmado' ORDER BY numero DESC`. Nombres en una sola consulta | — | 422 |

Los dos casos de escritura reciben el actor de la sesión; `pago_resuelto_por_id` nunca sale del cuerpo.

## 6 · Endpoints

| Método | Ruta | Roles | Entrada | Salida |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/pagos/pendientes` | `administrador` | `?pagina=&tamano=` | `200 PaginaDto<PagoPendienteDto>` |
| `GET` | `/api/v1/admin/pagos/{pedidoId}/captura` | `administrador` | — | `200 CapturaPagoDto` |
| `POST` | `/api/v1/admin/pagos/{pedidoId}/confirmar` | `administrador` | — | `200 PagoResueltoDto` |
| `POST` | `/api/v1/admin/pagos/{pedidoId}/rechazar` | `administrador` | `RechazarPagoDto` | `200 PagoResueltoDto` |
| `GET` | `/api/v1/admin/pagos/confirmados` | `administrador` | `?dia=&pagina=&tamano=` | `200 PaginaDto<PagoConfirmadoDto>` |

Cocinero y repartidor reciben 403 `SIN_PERMISO` en todas. Los `POST` exigen `X-CSRF-Token`. Todas las respuestas llevan `Cache-Control: no-store`.

### 6.1 DTO (de `ambrosia-admin/src/api/pagos-admin.contrato.ts`, con `metodo` → `{ id, nombre }`)

```ts
type ConsultaPaginaDto = { pagina?: number; tamano?: number };

type MetodoPagoPedidoDto = { id: string; nombre: string };

type PagoPendienteDto = {
  pedidoId: string;
  codigo: string;
  hora: string;
  cliente: string;
  plato: string;
  metodo: MetodoPagoPedidoDto;
  montoCentimos: number;
  tieneCaptura: boolean;
};

type CapturaPagoDto = { pedidoId: string; capturaUrl: string };

type RechazarPagoDto = { motivo?: string };

type PagoResueltoDto = {
  pedidoId: string;
  codigo: string;
  estado: "confirmado" | "rechazado";
};

type ConsultaPagosConfirmadosDto = ConsultaPaginaDto & { dia?: string };

type PagoConfirmadoDto = {
  pedidoId: string;
  codigo: string;
  cliente: string;
  metodo: MetodoPagoPedidoDto;
  totalCentimos: number;
};

type PaginaDto<T> = { items: T[]; total: number; pagina: number; tamano: number };
```

| Campo | Límites | Origen |
|---|---|---|
| `pagina` | entero ≥ 1, por defecto 1 | query |
| `tamano` | entero 1–50, por defecto 10 (la pantalla de pendientes usa 12) | query |
| `dia` | `YYYY-MM-DD` que existe | query; por defecto hoy en Lima |
| `pedidoId` | `^[a-z0-9-]{1,64}$` | `pedidos.id` |
| `codigo` | `^AM-\d{4,}$` | `pedidos.codigo` |
| `hora` | ISO 8601 con zona | `pedidos.creado_en` |
| `cliente` | 2–80 | `ConsultaClientes.nombres` (si el nombre tiene más de 80, se corta a 80) |
| `plato` | 1–80 | `pedidos.plato_nombre` |
| `metodo` | **cambio**: `{ id: ^[a-z0-9:-]{1,40}$, nombre: 1–40 }` | `metodo_pago_id`, `metodo_pago_nombre` |
| `montoCentimos` | entero ≥ 0 | `pedidos.total_centimos` |
| `tieneCaptura` | booleano | `comprobante_archivo_id IS NOT NULL` (siempre `true` con el backend, porque el comprobante es obligatorio; se mantiene por contrato) |
| `capturaUrl` | 1–20 000, `https:` en producción | `ConsultaArchivos.urlFirmada(archivoId, ARCHIVOS_FIRMA_SEGUNDOS)` (300 s) |
| `motivo` | recortado, 0–200, sin `<`, `>` ni control | cuerpo |
| `totalCentimos` | entero ≥ 0 | `pedidos.total_centimos` |

### 6.2 Errores por endpoint

| Endpoint | HTTP | `codigo` | Cuándo / mensaje |
|---|---|---|---|
| Todos | 401 | `NO_AUTENTICADO` / `TOKEN_VENCIDO` | Sin sesión o access vencido |
| Todos | 403 | `SIN_PERMISO` | Cocinero o repartidor |
| `POST` | 403 | `CSRF_INVALIDO` | Sin `X-CSRF-Token` válido |
| `pendientes`, `confirmados` | 422 | `VALIDACION` | `pagina` < 1, `tamano` fuera de 1–50 o `dia` inválido (`campos.pagina`, `campos.tamano`, `campos.dia`) |
| `captura`, `confirmar`, `rechazar` | 422 | `VALIDACION` | `pedidoId` no cumple el patrón (`campos.pedidoId`) |
| `rechazar` | 422 | `VALIDACION` | `motivo` > 200 (`campos.motivo = "Máximo 200 caracteres."`) o con `<`/`>` (`"Usa solo texto."`) |
| `captura` | 404 | `NO_ENCONTRADO` | `El pago no tiene captura por revisar.` (inexistente, sin comprobante o pago no pendiente) · `La captura aún se está procesando. Intenta en unos segundos.` |
| `confirmar`, `rechazar` | 404 | `NO_ENCONTRADO` | `El pedido no existe.` |
| `confirmar`, `rechazar` | 409 | `CONFLICTO` | `El pago ya fue resuelto por otra persona.` (otro administrador lo resolvió o el pedido ya avanzó) |

## 7 · Infraestructura

### 7.1 Puertos que usa

| Puerto | Módulo | Uso |
|---|---|---|
| `ConsultaClientes` (`CONSULTA_CLIENTES`) | `clientes` | `nombres(ids: string[]) → Map<string, string>` (una consulta `WHERE id IN (...)`) |
| `ConsultaArchivos` (`CONSULTA_ARCHIVOS`) | `archivos` (SPEC 02 §5.1) | `obtener(archivoId) → { id, clave, estado, proposito } \| null`; `urlFirmada(archivoId, segundos) → string \| null` |
| `ConsultaPagosDePedidos` (`CONSULTA_PAGOS_DE_PEDIDOS`) | `pedidos` (§7.2, SPEC 02 §5.1) | `contarPendientes()`, `listarPendientes(skip, take)`, `listarConfirmados(dia, skip, take)`, `paraResolver(pedidoId)` y `ultimoComprobante(pedidoId)`, cada uno con el DTO de §7.2 |
| `ComandosPedidos` (`COMANDOS_PEDIDOS`) | `pedidos` (SPEC 13 §7.2, SPEC 02 §5.1) | `resolverPago({ pedidoId, resultado, motivo?, actorId }, tx) → Resultado<PagoResuelto, "ya_resuelto" \| "no_encontrado">` |
| `RegistroAuditoria`, `Outbox`, `UnidadDeTrabajo`, `Reloj` | shared | Auditoría y eventos `pago.*` en la misma `tx` |

### 7.2 Puerto `ConsultaPagosDePedidos` (implementado en el módulo `pedidos`)

La SPEC 13 creó el puerto con `paraResolver`. Esta spec le agrega `contarPendientes`, `listarPendientes`, `listarConfirmados` y `ultimoComprobante`.

Puerto de lectura en `pedidos/application/public/consulta-pagos-de-pedidos.ts` (símbolo `CONSULTA_PAGOS_DE_PEDIDOS`). Lo implementa `PrismaConsultaPagosDePedidos` en `pedidos/infrastructure/persistence/prisma-consulta-pagos-de-pedidos.ts`, con un mapeador explícito (`pedidos/infrastructure/mappers/pago-de-pedido.mapper.ts`) de la fila Prisma a los tipos públicos `PagoPendiente`, `PagoConfirmado`, `PedidoParaResolver` y `ComprobanteReciente`, definidos en el mismo archivo del puerto. `pagos` no importa Prisma ni los modelos de `pedidos`. Las consultas son estas:

**Pendientes**

```ts
const DONDE_PENDIENTE = { estado: "recibido", estadoPago: "por_confirmar" } as const;

const SELECT_PENDIENTE = {
  id: true, codigo: true, creadoEn: true, clienteId: true, platoNombre: true,
  metodoPagoId: true, metodoPagoNombre: true, totalCentimos: true, comprobanteArchivoId: true,
} as const;
```

- `contarPendientes()` = `count({ where: DONDE_PENDIENTE })`.
- `listarPendientes(skip, take)` = `findMany({ where: DONDE_PENDIENTE, orderBy: [{ creadoEn: "asc" }, { id: "asc" }], skip, take, select: SELECT_PENDIENTE })`.
- Los dos usan el índice parcial `pedidos_pagos_pendientes_idx`.

**Confirmados**

- `findMany({ where: { dia, estadoPago: "confirmado" }, orderBy: { numero: "desc" }, skip, take, select: { id, codigo, clienteId, metodoPagoId, metodoPagoNombre, totalCentimos } })` + `count` con el mismo `where`.

**Lectura para resolver**

- `findUnique({ where: { id }, select: { id, codigo, clienteId, estado, estadoPago, comprobanteArchivoId } })`.

**Último comprobante**

- `comprobantePago.findFirst({ where: { pedidoId }, orderBy: { subidoEn: "desc" }, select: { archivoId: true } })`.

**Resolución con bloqueo optimista**: es la implementación de `ComandosPedidos.resolverPago` en el módulo `pedidos` (`pedidos/infrastructure/persistence/prisma-comandos-pedidos.ts`, SPEC 13 §7.2). `pagos` no ejecuta este `UPDATE`. Dentro de la `tx` del llamador:

```sql
UPDATE pedidos
SET estado_pago = ${nuevoEstado}::"EstadoPago",
    pago_resuelto_por_id = ${actorId}::uuid,
    pago_resuelto_en = ${ahora},
    motivo_rechazo = ${motivo},
    version = version + 1,
    actualizado_en = ${ahora}
WHERE id = ${pedidoId}::uuid
  AND estado = 'recibido'
  AND estado_pago = 'por_confirmar';
```

- Se ejecuta con `$executeRaw` (plantilla etiquetada) o con `pedido.updateMany` con el mismo `where`.
- Si el pedido no existe → `no_encontrado`. Si afecta 0 filas → `ya_resuelto`, que `pagos` traduce a 409 `PagoYaResuelto`.
- Dos administradores que confirman a la vez: el primero cambia la fila y el segundo encuentra `estado_pago ≠ por_confirmar` y recibe 409. No hace falta `SELECT ... FOR UPDATE`.

**Auditoría**

`registroAuditoria.registrar({ actorId, actorRol: "administrador", accion: "pago.confirmado" | "pago.rechazado", recurso: "pedido", recursoId: pedidoId, datos: { codigo, motivo } }, tx)`.

`motivo` solo se guarda en el rechazo.

### 7.3 Controlador y presentador

| Archivo | Contenido |
|---|---|
| `pagos/infrastructure/http/pagos-admin.controller.ts` | `@Controller("admin/pagos")`, `@Roles("administrador")`; DTO de query con `@Type(() => Number)`, `@IsInt`, `@Min`, `@Max`; `@Param("pedidoId")` con `@Matches(/^[a-z0-9-]{1,64}$/)` |
| `pagos/infrastructure/http/dto/rechazar-pago.body.ts` | `@IsOptional() @IsString() @MaxLength(200) @Matches(/^[^<>\p{Cc}]*$/u)` y `@Transform` que recorta |
| `pagos/infrastructure/http/pagos-admin.presenter.ts` | Fila + nombre → DTO; `metodo = { id: metodoPagoId, nombre: metodoPagoNombre }` |

### 7.4 Caché

Ninguna. Los pagos cambian cada pocos segundos y la pantalla los consulta cada 15 s.

### 7.5 Módulo Nest

`PagosModule` (el mismo de la SPEC 13) registra los cinco casos de uso con `useFactory`, importa `ClientesModule` (`CONSULTA_CLIENTES`), `ArchivosModule` (`CONSULTA_ARCHIVOS`) y `PedidosModule` (`COMANDOS_PEDIDOS` y `CONSULTA_PAGOS_DE_PEDIDOS`).

## 8 · Rendimiento

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 05 | Paginación | Pendientes y confirmados paginados en el servidor (`tamano` ≤ 50); la pantalla de pendientes pide 12 cada 15 s | e2e: `tamano=51` → 422 |
| 08 | Sin N+1 | Una consulta para la página + una `IN (...)` para nombres, sin importar el tamaño | Prueba de integración que cuenta consultas: pendientes = 3 (count, página, nombres) |
| 16 | Paralelo | `count` y página con `Promise.all` | Traza OTel |
| 17 | Índices | Índice parcial para pendientes; `(dia, estado, estado_pago)` para confirmados | `EXPLAIN ANALYZE` de pendientes con 100 000 pedidos: `Index Scan using pedidos_pagos_pendientes_idx`, < 5 ms |
| 24 | Columnas necesarias | La captura **no** viaja en las listas: solo `tieneCaptura`. La URL firmada se pide al abrir "Ver captura" | Revisión de `SELECT_PENDIENTE` |

## 9 · Seguridad

- **Roles**: solo `administrador` (decisión del dueño: es quien confirma pagos).
- **Captura**: nunca pública. URL firmada con HMAC (`PII_CLAVE_HASH`) que caduca a los 300 s (`ARCHIVOS_FIRMA_SEGUNDOS`), servida con `Cache-Control: private, no-store`, `nosniff` y `Content-Disposition: inline` (SPEC 02 §6.8). Solo se firma si el pago está pendiente.
- **Bloqueo optimista**: ningún pago se resuelve dos veces. La resolución guarda quién y cuándo (`pago_resuelto_por_id`, `pago_resuelto_en`) y el motivo; estos datos no salen en las respuestas.
- **Auditoría**: una fila de `auditoria` por resolución, en la misma transacción.
- **PII**: las listas solo traen el nombre del cliente; nunca teléfono ni dirección. El evento lleva ids, código y motivo.
- **Validación**: el motivo es texto seguro de hasta 200 caracteres; el filtro devuelve 422 con `campos.motivo`.

## 10 · Uso en las webs

### 10.1 `ambrosia-admin` (conexión real en la SPEC 20)

| Endpoint | Archivo | `// TODO:` que se resuelve |
|---|---|---|
| Fábrica | `src/modulos/pagos/infraestructura/fabrica-repositorio-pagos.ts:6` | "devolver crearRepositorioPagosHttp() (GET y POST /admin/pagos/..., specs-backend/admin/BACKEND.md §9) cuando USAR_MOCKS sea false (SPEC 20)." |
| `GET /admin/pagos/pendientes` | `src/modulos/pagos/infraestructura/mocks/repositorio-pagos-mock.ts:18` | "GET /admin/pagos/pendientes?pagina=&tamano= (specs-backend/admin/BACKEND.md §9)." |
| `GET /admin/pagos/{pedidoId}/captura` | `repositorio-pagos-mock.ts:27` | "GET /admin/pagos/{pedidoId}/captura (specs-backend/admin/BACKEND.md §9)." |
| `POST /admin/pagos/{pedidoId}/confirmar` | `repositorio-pagos-mock.ts:32` | "POST /admin/pagos/{pedidoId}/confirmar (specs-backend/admin/BACKEND.md §9)." |
| `POST /admin/pagos/{pedidoId}/rechazar` | `repositorio-pagos-mock.ts:37` | "POST /admin/pagos/{pedidoId}/rechazar { motivo? } (specs-backend/admin/BACKEND.md §9)." |
| `GET /admin/pagos/confirmados` | `repositorio-pagos-mock.ts:44` | "GET /admin/pagos/confirmados?dia=&pagina=&tamano= (specs-backend/admin/BACKEND.md §9)." |
| Captura de demostración | `src/mock-server/seeds/pedidos.ts:55` | "reemplazar por la captura de pago real (URL firmada del backend, specs-backend/admin/BACKEND.md §9)." Se borra con el `mock-server`: la captura sale de la semilla del backend (`prisma/seed/assets/comprobante-demo.png`, SPEC 03 §7.2) |

### 10.2 Cambios de contrato en `ambrosia-admin`

| Archivo | Cambio |
|---|---|
| `src/api/pagos-admin.contrato.ts` | `PagoPendienteDto.metodo` y `PagoConfirmadoDto.metodo` pasan de `esquemaMetodoPagoPedidoDto` (enum) a `z.object({ id: z.string().regex(/^[a-z0-9-]{1,40}$/), nombre: z.string().trim().min(1).max(40) })` |
| `src/api/pedidos-admin.contrato.ts` | `esquemaMetodoPagoPedidoDto` se reemplaza por ese objeto (lo usa también `PedidoAdminDto.pago.metodo`, SPEC 15) |
| `src/modulos/pagos/dominio/pago.ts` (líneas 16 y 25) | `metodo: MetodoPago` pasa a `{ id, nombre }`; la pantalla muestra `metodo.nombre` |
| CSP de la web del admin | `img-src` se queda en `'self'`: el admin convierte `capturaUrl` en una ruta relativa `/api/v1/archivos/…` del mismo origen (SPEC 20 D1) |

### 10.3 `ambrosia-frontend`

Sin consumo directo. El rechazo llega al cliente como notificación (SPEC 13 §4.3) y como `estadoPago = "rechazado"` + `motivoRechazo` en `GET /me/pedidos/activo`.

## 11 · Pruebas

### 11.1 Unitarias

- `estaPendiente`: `recibido` + `por_confirmar` → `true`; `recibido` + `rechazado` → `false`; `en_cocina` + `confirmado` → `false`.
- `MotivoRechazo`: `"  Monto incompleto  "` → `"Monto incompleto"`; `""` → `null`; 201 caracteres → error; `"<b>"` → error.
- `ConfirmarPagoUseCase` con fakes:
  - Pendiente → `{ estado: "confirmado" }`, 1 evento `pago.confirmado`, 1 auditoría con `actorId`.
  - Ya confirmado → 409 `El pago ya fue resuelto por otra persona.`.
  - El fake del repositorio devuelve 0 filas en el `UPDATE` (carrera) → 409.
  - Inexistente → 404 `El pedido no existe.`.
- `RechazarPagoUseCase`: motivo `"Monto incompleto"` → evento con `motivo: "Monto incompleto"`; sin motivo → `motivo: null`.
- `ObtenerCapturaUseCase`: pendiente con archivo `listo` → `capturaUrl` que contiene `exp=` y `firma=`; archivo `pendiente` → 404 `La captura aún se está procesando. Intenta en unos segundos.`; pago confirmado → 404 `El pago no tiene captura por revisar.`.

### 11.2 Integración (Testcontainers)

Fijación: 3 pedidos pendientes creados a las 09:10, 09:05 y 09:20 de hoy, uno pendiente de ayer a las 10:00 y uno confirmado hoy.

- `listarPendientes(0, 10)` → 4 ítems en el orden ayer 10:00, hoy 09:05, 09:10, 09:20; `total = 4`.
- `listarPendientes(2, 2)` → 2 ítems (09:10, 09:20).
- Dos `ConfirmarPagoUseCase` simultáneos sobre el mismo pedido → uno devuelve 200 y el otro 409; en la base hay 1 fila de auditoría y 1 evento.
- Confirmar y rechazar el mismo pedido a la vez → solo una de las dos gana.
- Pendientes con 12 ítems = 3 consultas SQL (contador de Prisma).
- `EXPLAIN` de `contarPendientes` usa `pedidos_pagos_pendientes_idx`.

### 11.3 E2E (semilla demo)

1. Administrador: `GET /admin/pagos/pendientes?tamano=12` → 200, `total = 3` (los 3 "por confirmar" de la semilla), cada ítem con `metodo.nombre` (`Yape`, `Plin` o `Transferencia`).
2. `GET /admin/pagos/{id}/captura` → 200; `GET` a `capturaUrl` → 200 `image/webp` con `nosniff`; la misma URL después de 301 s (reloj del almacén adelantado) → 404.
3. `POST /admin/pagos/{id}/confirmar` → 200 `{ estado: "confirmado" }`; repetir → 409 `CONFLICTO`; `GET /admin/pagos/pendientes` → `total = 2`.
4. `POST /admin/pagos/{id}/rechazar` con `{ "motivo": "El monto no coincide" }` → 200 `{ estado: "rechazado" }`; el cliente ve `No pudimos confirmar tu pago` en `GET /me/notificaciones` (< 5 s) y `motivoRechazo = "El monto no coincide"` en `GET /me/pedidos/activo`.
5. Tras el reenvío del cliente (SPEC 13), el pedido vuelve a `GET /admin/pagos/pendientes`.
6. `{ "motivo": "<script>" }` → 422 `VALIDACION` con `campos.motivo`.
7. `GET /admin/pagos/confirmados` (hoy) → los confirmados del día, del código más nuevo al más antiguo.
8. Cocinero → 403 `SIN_PERMISO` en los cinco endpoints. Repartidor → 403.
9. Sin `X-CSRF-Token` en confirmar → 403 `CSRF_INVALIDO`.
10. `GET /admin/pagos/confirmados?tamano=51` → 422.

## 12 · Criterios de aceptación

1. Pendientes: todos los días, del más antiguo al más nuevo, paginados, sin URL de captura.
2. La captura solo se entrega como URL firmada de 300 s, y solo si el pago está por confirmar.
3. Confirmar y rechazar usan `UPDATE ... WHERE estado_pago = 'por_confirmar' AND estado = 'recibido'`; con 0 filas responden 409 `El pago ya fue resuelto por otra persona.`.
4. Cada resolución guarda `pago_resuelto_por_id`, `pago_resuelto_en` y el motivo, escribe auditoría y deja el evento en el outbox en la misma transacción.
5. El cliente recibe la notificación del rechazo con el motivo.
6. `metodo` sale como `{ id, nombre }` en los DTO.
7. Solo el administrador accede; los demás roles reciben 403.
8. `pnpm verificar`, integración y e2e en verde; cobertura ≥ 90 % en `domain` y `application` de `pagos`.

## 13 · Supuestos y pendientes

- El motivo del rechazo es **opcional** (como hoy en el admin). Pendiente del dueño: si pasa a obligatorio, solo cambia `RechazarPagoDto` (`@IsNotEmpty`) y el contrato de la web.
- `hora` del pago pendiente es la creación del pedido, también después de un reenvío. El orden de la lista no cambia con el reenvío.
- `tieneCaptura` se conserva aunque con el backend siempre sea `true`, para no romper el contrato.
- `ConsultaArchivos` (`obtener`, `urlFirmada`) es el puerto público de `archivos` de la SPEC 02 §5.1.
- Si el pedido ya avanzó por otro camino (por ejemplo, fue confirmado y está en cocina), confirmar o rechazar responde el mismo 409 del mock, aunque el texto diga "por otra persona".
