# SPEC 19 · Integración de la web del cliente con el backend

> Estado: **pendiente** · Depende de: 01–18 (backend levantado con la semilla demo) · Repositorio: `ambrosia-frontend` (no toca `ambrosia-backend`) · Cerebro backend: §2 (sesión, CSRF), §6 (errores), §7 (seguridad) · Cerebro web: §2, §2.1, §7, §8, §9, §11, §12 · Reconciliación: R1–R20 de la SPEC 00 (`spec-00-reconciliacion.md`) mandan sobre las specs 01–18

## 1 · Objetivo

Conectar `ambrosia-frontend` con `ambrosia-backend` sin tocar las pantallas más de lo que piden las decisiones del dueño:

1. Alinear los contratos de `src/api/` con los DTO reales de las specs 05, 07, 09, 12, 13 y 17, y ajustar a la vez el servidor mock para que todo siga en verde hasta el corte.
2. Aplicar en dominio, casos de uso y pantallas lo que cambió de negocio: catálogo sin alérgenos ni ingredientes, porción fija del admin, foto real, teléfono obligatorio, métodos de pago dinámicos, franja Inmediata, reenvío de la captura rechazada y notificaciones de pago.
3. Completar el cliente HTTP: CSRF de doble envío, `multipart/form-data`, refresh único ante `TOKEN_VENCIDO`, reintentos seguros y mismo origen con `rewrites` (R1).
4. Escribir un adaptador `http/` por puerto, con el mismo mapeador que el mock, y cambiar cada fábrica a `USAR_MOCKS ? mock : http`.
5. Sesión real: Google Identity Services (R5), `src/proxy.ts`, CSP con nonce y métricas (R3).
6. Corte: pruebas de contrato contra el backend, `NEXT_PUBLIC_USAR_MOCKS=false`, borrar `src/mock-server/` y actualizar `CLAUDE.md` y `CEREBRO.md`.

Al terminar, los 33 `// TODO:` del repositorio quedan resueltos (§10) y `grep -rn "TODO:" src next.config.ts` no devuelve nada.

## 2 · Alcance

### 2.1 Entra

| Fase | Qué | Secciones |
|---|---|---|
| 1 · Contratos | Diff de esquemas Zod por archivo de `src/api/` y ajuste del servidor mock | §3 |
| 2 · Dominio y pantallas | Cambios mínimos de dominio, aplicación, componentes, textos y pruebas por cada decisión | §4, §5 |
| 3 · Cliente HTTP | `http-client.ts`, `rewrites`, variables de entorno | §7.1, §7.2 |
| 4 · Adaptadores `http/` | Un adaptador por puerto (12 puertos), fábricas, errores de dominio compartidos, archivos para multipart | §6, §7.3 |
| 5 · Sesión real | Botón de Google (GIS), `sesion.store` como caché visual, `src/proxy.ts`, CSP con nonce, métricas | §7.4, §7.5 |
| 6 · Corte | Pruebas de contrato contra mock y http, `USAR_MOCKS=false`, borrar el mock, migrar pruebas, bundle, documentación | §7.6, §11.4 |

### 2.2 No entra

- Ningún cambio en `ambrosia-backend`. Lo que esta spec descubre que falta allí va a §13 como pendiente.
- `ambrosia-admin` (es la SPEC 20).
- Notificaciones push, SSE o WebSocket: el seguimiento sigue con sondeo de 15 s (SPEC 13 §7.7).
- Pagos en línea reales: la captura sigue siendo el comprobante.
- Dependencias nuevas. GIS se carga con `next/script`; el tarro de cookies de las pruebas de contrato es código propio.
- Pantallas nuevas fuera de las listadas en §5.

### 2.3 Orden de commits sugerido

Un commit por fila, en este orden. Cada commit deja `pnpm verificar` en verde (con `--maxWorkers=2`).

| # | Commit | Fase |
|---|---|---|
| 1 | `feat(api): contratos del backend real y servidor mock alineado` | 1 |
| 2 | `feat(menu): catalogo sin alergenos ni tintes, porcion fija y foto` | 2 |
| 3 | `feat(perfil): celular obligatorio en completa tu perfil` | 2 |
| 4 | `feat(pago): metodos de pago dinamicos` | 2 |
| 5 | `feat(pedido): franja inmediata y hora de apertura` | 2 |
| 6 | `feat(seguimiento): estado del pago y reenvio de la captura` | 2 |
| 7 | `feat(notificaciones): notificaciones de pago` | 2 |
| 8 | `feat(http): csrf, multipart, refresh unico e idempotencia` | 3 |
| 9 | `feat(config): rewrites a URL_BACKEND y variables de entorno` | 3 |
| 10 | `feat(http): adaptadores http de sesion, perfil, plan y control` | 4 |
| 11 | `feat(http): adaptadores http de asistente, menu y entrega` | 4 |
| 12 | `feat(http): adaptadores http de pagos, seguimiento, historial, notificaciones y reclamaciones` | 4 |
| 13 | `feat(autenticacion): google identity services y sesion real` | 5 |
| 14 | `feat(seguridad): proxy.ts con redirecciones y csp con nonce` | 5 |
| 15 | `feat(metricas): baliza same-origin en text/plain` | 5 |
| 16 | `test(contrato): pruebas de contrato contra el backend (pnpm test:contrato)` | 6 |
| 17 | `chore(config): NEXT_PUBLIC_USAR_MOCKS=false` | 6 |
| 18 | `test: pruebas de componentes con fakes en lugar del servidor mock` | 6 |
| 19 | `refactor: borrar src/mock-server y los adaptadores mock` | 6 |
| 20 | `docs: CLAUDE.md y CEREBRO.md con el backend real` | 6 |

## 3 · Modelo de datos (Fase 1 · Contratos)

Regla de la fase: cada cambio de `src/api/` llega en el mismo commit que el ajuste del servidor mock (`src/mock-server/`) y de los mapeadores que dejan de compilar. Las pantallas todavía no cambian de comportamiento salvo lo imprescindible para compilar; eso es la Fase 2.

### 3.1 `comun.contrato.ts`

Se agregan (se mueven aquí desde `pedido.contrato.ts`, que los tenía privados):

```ts
export const PATRON_ID_CONFIG = /^[a-z0-9:-]{1,40}$/;

export const esquemaIdConfig = z.string().regex(PATRON_ID_CONFIG);

export const PATRON_TEXTO_SEGURO = /^[^<>\p{Cc}]*$/u;

export const esquemaTextoSeguro = (maximo: number) =>
  z.string().trim().max(maximo).regex(PATRON_TEXTO_SEGURO, "Usa solo texto.");

export const PATRON_CELULAR = /^9\d{8}$/;

export const esquemaCelularDto = z
  .string()
  .regex(PATRON_CELULAR, "Escribe un celular de 9 dígitos que empiece con 9.");
```

`esquemaId` (`^[a-z0-9-]{1,64}$`) no cambia: acepta los UUID v7 en minúsculas del backend.

### 3.2 `error-api.ts` (R4, R16)

```ts
export const ESTADOS_ERROR_API = {
  NO_AUTENTICADO: 401,
  TOKEN_VENCIDO: 401,
  CREDENCIALES_INVALIDAS: 401,
  SIN_PERMISO: 403,
  CSRF_INVALIDO: 403,
  NO_ENCONTRADO: 404,
  CONFLICTO: 409,
  PEDIDO_YA_EXISTE: 409,
  VALIDACION: 422,
  REGLA_NEGOCIO: 422,
  PEDIDOS_CERRADOS: 422,
  ARCHIVO_INVALIDO: 422,
  DEMASIADOS_INTENTOS: 429,
  INTERNO: 500,
  SERVICIO_NO_DISPONIBLE: 503,
} as const;
```

`esquemaErrorApiDto` no cambia; `campos.reintentarEn` (429) llega como texto ISO dentro de `campos`. Prueba nueva en `src/api/tests/error-api.test.ts`: `crearErrorApi("SERVICIO_NO_DISPONIBLE", "…").estado === 503` y `crearErrorApi("TOKEN_VENCIDO", "…").estado === 401`.

### 3.3 `endpoints.ts`

- Se quita el `// TODO:` de la línea 3: las rutas quedan confirmadas por las specs 02, 04, 05, 07, 09–13 y 17.
- Se agregan:

```ts
export const PREFIJO_API = "/api/v1";

export const ENDPOINTS = {
  auth: {
    refrescar: { metodo: "POST", ruta: "/auth/refresh" },
  },
  pedidos: {
    crear: { metodo: "POST", ruta: "/pedidos" },
    activo: { metodo: "GET", ruta: `${PREFIJO_USUARIO}/pedidos/activo` },
    delMes: { metodo: "GET", ruta: `${PREFIJO_USUARIO}/pedidos?mes={mes}` },
    reenviarComprobante: { metodo: "POST", ruta: `${PREFIJO_USUARIO}/pedidos/{id}/comprobante` },
  },
  metricas: {
    registrar: { metodo: "POST", ruta: "/metricas-web" },
  },
} as const;
```

(Se muestran solo las claves nuevas o cambiadas; el resto del objeto sigue igual.) Todas las rutas son relativas a `PREFIJO_API`.

### 3.4 `menu.contrato.ts` (SPEC 12 §6 y §10.2)

| Cambio | Antes | Después |
|---|---|---|
| Import | `esquemaNombreIngrediente` de `perfil.contrato` | Se quita |
| `TINTES_PLATO`, `TintePlatoDto`, `tinte` | enum de 4 tintes, `tinte` nullable | Se eliminan |
| `alergenos` | `array(esquemaNombreIngrediente).max(20)` | Se elimina |
| `ingredientes` | `array(string 1–40).min(1).max(30)` | Se elimina |
| `precioPor100Centimos` | `esquemaCentimos` | `esquemaCentimos.nullable()` |
| `porcionFija` | no existe | `esquemaPorcionFijaDto.nullable()` |
| Coherencia | — | `refine`: precio por 100 **o** porción fija, nunca los dos ni ninguno |
| `icono` | `enum(ICONOS_PLATO)` | Igual; el backend solo envía `general`, `carbohidrato`, `ensalada` y `bebida` |
| `fotoUrl` | `z.url().max(500).nullable()` | Igual, ahora con valor cuando el admin sube la foto |

Esquemas nuevos (Zod 4 no permite `.extend()` sobre un objeto con `refine`, por eso hay una base sin refinar):

```ts
export const esquemaPorcionFijaDto = z.object({
  cantidad: z.number().int().min(1).max(5000),
  unidad: z.enum(UNIDADES_PORCION),
  precioCentimos: z.number().int().min(1),
});

const esquemaItemMenuBaseDto = z.object({
  id: esquemaId,
  tipo: esquemaTipoItemMenuDto,
  nombre: z.string().trim().min(1).max(80),
  icono: z.enum(ICONOS_PLATO),
  fotoUrl: z.url().max(500).nullable(),
  porCada100: esquemaNutricionPor100Dto,
  precioPor100Centimos: esquemaCentimos.nullable(),
  porcionFija: esquemaPorcionFijaDto.nullable(),
});

const precioCoherente = (item: {
  precioPor100Centimos: number | null;
  porcionFija: unknown;
}): boolean => (item.porcionFija === null) === (item.precioPor100Centimos !== null);

const MENSAJE_PRECIO = {
  message: "El ítem lleva precio por 100 o porción fija.",
  path: ["precioPor100Centimos"],
};

export const esquemaItemMenuDto = esquemaItemMenuBaseDto.refine(precioCoherente, MENSAJE_PRECIO);

export const esquemaPlatoDto = esquemaItemMenuBaseDto
  .extend({
    tipo: z.literal("menu"),
    carbohidratoBase: esquemaId,
    opciones: z.object({
      carbohidratos: z.array(esquemaOpcionDto).min(1).max(20),
      bebidas: z.array(esquemaOpcionDto).max(20),
      ensaladas: z.array(esquemaOpcionDto).max(20),
    }),
  })
  .refine(precioCoherente, MENSAJE_PRECIO);

export type PorcionFijaDto = z.infer<typeof esquemaPorcionFijaDto>;
```

`esquemaMenuDelDiaDto`, `esquemaPedirPorcionDto`, `esquemaComponentePorcionDto` y `esquemaPorcionDto` no cambian.

### 3.5 `perfil.contrato.ts` (SPEC 09 §6.2)

```ts
export const esquemaDatosInicialesDto = z.object({
  anioNacimiento: z.number().int().min(1900).max(2100),
  sexo: esquemaSexoDto,
  telefono: esquemaCelularDto,
});
```

Lo hereda `esquemaPerfilDto.datosIniciales`. `VERSION_CONSENTIMIENTO` sigue en `v1.0-2026-11` (igual que `configuracion.version_consentimiento`). La prueba `api/tests/perfil.contrato.test.ts` suma: `"987000001"` válido; `"887000001"`, `"98700000"` y `"9870000011"` inválidos.

### 3.6 `pago.contrato.ts` (SPEC 07 §6.3, SPEC 13 §10.2)

Archivo completo nuevo. Se borran `METODOS_PAGO` y `esquemaMetodoPagoDto` (también de `src/api/index.ts`, línea 212).

```ts
import { z } from "zod";
import { esquemaIdConfig } from "./comun.contrato";

export const TIPOS_METODO_PAGO = ["billetera", "transferencia"] as const;

export const MAXIMO_METODOS_PAGO = 10;

const esquemaTexto = (maximo: number) => z.string().trim().min(1).max(maximo);

const esquemaNumeroCelularDto = z.string().regex(/^[0-9 ]{9,15}$/);

const esquemaCuentaBancariaDto = z.string().regex(/^[0-9-]{6,30}$/);

const camposComunes = {
  id: esquemaIdConfig,
  titulo: esquemaTexto(40),
  descripcion: z.string().trim().max(160),
};

export const esquemaDatosBilleteraDto = z.object({
  ...camposComunes,
  tipo: z.literal("billetera"),
  numero: esquemaNumeroCelularDto,
  titular: esquemaTexto(80),
});

export const esquemaDatosTransferenciaDto = z.object({
  ...camposComunes,
  tipo: z.literal("transferencia"),
  banco: esquemaTexto(60),
  cuenta: esquemaCuentaBancariaDto,
  cci: esquemaCuentaBancariaDto,
  razonSocial: esquemaTexto(80),
});

export const esquemaDatosMetodoDto = z.discriminatedUnion("tipo", [
  esquemaDatosBilleteraDto,
  esquemaDatosTransferenciaDto,
]);

export const esquemaDatosPagoDto = z.object({
  metodos: z
    .array(esquemaDatosMetodoDto)
    .min(1)
    .max(MAXIMO_METODOS_PAGO)
    .refine(
      (metodos) => new Set(metodos.map(({ id }) => id)).size === metodos.length,
      "Cada método de pago aparece una sola vez.",
    ),
});

export const esquemaMetodoPagoPedidoDto = z.object({
  id: esquemaIdConfig,
  nombre: z.string().trim().min(1).max(40),
});

export type TipoMetodoPagoDto = (typeof TIPOS_METODO_PAGO)[number];
export type DatosBilleteraDto = z.infer<typeof esquemaDatosBilleteraDto>;
export type DatosTransferenciaDto = z.infer<typeof esquemaDatosTransferenciaDto>;
export type DatosMetodoDto = z.infer<typeof esquemaDatosMetodoDto>;
export type DatosPagoDto = z.infer<typeof esquemaDatosPagoDto>;
export type MetodoPagoPedidoDto = z.infer<typeof esquemaMetodoPagoPedidoDto>;
```

### 3.7 `pedido.contrato.ts` (SPEC 07 §6.3, R6, R7, R8)

| Cambio | Antes | Después |
|---|---|---|
| `esquemaIdConfig`, `esquemaTextoSeguro` | privados | importados de `comun.contrato` |
| `MAXIMO_ZONAS_REPARTO` | 30 | **20** (R8) |
| `LocalRecojoDto.direccion` | 1–120 | **1–160** (R7); constante `LONGITUD_MAXIMA_DIRECCION_LOCAL = 160` |
| `ConfigEntregaDto.horaInicioPedidos` | no existe | `esquemaHoraDto` |
| `ConfigEntregaDto.inmediata` | no existe | `{ minimoMin, maximoMin } \| null` |
| `ConfigEntregaDto.ignorarHorarioDemo` | `boolean` | **se quita** (el servidor ya abre el horario en demo) |
| Franja con id `inmediata` | permitida | rechazada en `franjas` (id reservado, SPEC 07 §4.1) |

```ts
export const ID_FRANJA_INMEDIATA = "inmediata";

export const esquemaEntregaInmediataDto = z
  .object({
    minimoMin: z.number().int().min(1).max(240),
    maximoMin: z.number().int().min(1).max(240),
  })
  .refine((rango) => rango.minimoMin < rango.maximoMin, {
    message: "El rango de la entrega inmediata está invertido.",
  });

export const esquemaLocalRecojoDto = z.object({
  nombre: z.string().trim().min(1).max(80),
  direccion: z.string().trim().min(1).max(LONGITUD_MAXIMA_DIRECCION_LOCAL),
  lat: esquemaLatitudDto,
  lng: esquemaLongitudDto,
});

export const esquemaConfigEntregaDto = z
  .object({
    horaInicioPedidos: esquemaHoraDto,
    horaLimitePedidos: esquemaHoraDto,
    pedidosAbiertos: z.boolean(),
    telefonoAtencion: z.string().regex(/^[0-9 ]{6,20}$/),
    franjas: z
      .array(esquemaFranjaDto)
      .min(1)
      .max(MAXIMO_FRANJAS)
      .refine((franjas) => franjas.every(({ id }) => id !== ID_FRANJA_INMEDIATA), {
        message: "El id inmediata está reservado.",
      }),
    inmediata: esquemaEntregaInmediataDto.nullable(),
    zonasReparto: z.array(esquemaZonaRepartoDto).max(MAXIMO_ZONAS_REPARTO),
    localRecojo: esquemaLocalRecojoDto,
    puntosRecojoProximamente: z.number().int().min(0).max(50),
  })
  .refine((config) => config.horaInicioPedidos < config.horaLimitePedidos, {
    message: "La hora de apertura debe ser anterior a la hora límite.",
    path: ["horaInicioPedidos"],
  });

export type EntregaInmediataDto = z.infer<typeof esquemaEntregaInmediataDto>;
```

`esquemaFranjaDto`, `esquemaZonaRepartoDto`, `esquemaGuardarDireccionDto`, `esquemaDireccionDto` y `esquemaDireccionDePuntoDto` no cambian.

### 3.8 `pedidos.contrato.ts` (SPEC 13 §6 y §10.2, R9, R12)

| Campo | Antes | Después |
|---|---|---|
| `CrearPedidoDto.metodoPago` | `z.enum(["yape","plin","transferencia"])` | `esquemaIdConfig` (R6 manda sobre el `^[a-z0-9-]{1,40}$` de la SPEC 13) |
| `CrearPedidoDto.plato.notaCocina` | `.max(200).regex(/^[^\p{Cc}]*$/u)` | `.max(200).regex(PATRON_TEXTO_SEGURO, "Usa solo texto.")` (R9) |
| `PedidoDto.metodoPago` | enum | `esquemaMetodoPagoPedidoDto` (`{ id, nombre }`) |
| `PedidoDto.motivoRechazo` | no existe | `z.string().trim().min(1).max(200).nullable()` |
| `PedidoDto.nota` | `1–200 o null` | igual, con `PATRON_TEXTO_SEGURO` |
| `PedidoDto.franja` | franja normal | también `{ id: "inmediata", inicio, fin }` (el esquema ya lo acepta) |
| `PedidoDto.local` | `LocalRecojoDto` 120 | `LocalRecojoDto` 160 (hereda §3.7) |
| Reenvío | no existe | `esquemaReenviarComprobanteDto` y nombres de partes multipart |

```ts
export const PARTES_CREAR_PEDIDO = { datos: "datos", comprobante: "comprobante" } as const;

export const PARTES_REENVIO_COMPROBANTE = { origen: "origen", comprobante: "comprobante" } as const;

export const esquemaReenviarComprobanteDto = z.object({
  origen: esquemaOrigenComprobanteDto,
});

export type ReenviarComprobanteDto = z.infer<typeof esquemaReenviarComprobanteDto>;
```

El resto de `esquemaPedidoDto` sigue igual (copia campo por campo de la SPEC 13 §6.1).

### 3.9 `reclamaciones.contrato.ts` (SPEC 17, R12)

Sin cambios de esquema. Se agrega:

```ts
export const PARTES_RECLAMACION = { hoja: "hoja", adjuntos: "adjuntos" } as const;
```

### 3.10 Sin cambios

`sesion.contrato.ts`, `asistente.contrato.ts`, `medidas.contrato.ts`, `plan-calorico.contrato.ts`, `control-diario.contrato.ts`, `notificaciones.contrato.ts` (el tipo `pago` ya existe). `src/api/index.ts` reexporta lo nuevo y deja de exportar `METODOS_PAGO`, `esquemaMetodoPagoDto`, `TINTES_PLATO` y `TintePlatoDto`.

### 3.11 Ajustes del servidor mock en la misma fase

| Archivo de `src/mock-server/` | Ajuste |
|---|---|
| `db.ts` | `CLAVE_DB` pasa a `ambrosia:servidor-mock:v2` y `version: z.literal(2)` (los datos guardados con el contrato viejo se descartan solos). `esquemaConfiguracionDb`: + `horaInicioPedidos` (default `"08:00"`), + `inmediata` (default `null`), + `metodosPago` (`{ id, nombre, activo }[]` derivado de `DATOS_PAGO_DEMO`), `ignorarHorarioDemo` se queda **solo dentro del mock** (ya no sale en el DTO), `porcionBebidaMl` default **250** |
| `seed.ts` | `ITEMS_MENU_DEMO` igual a la semilla del backend (SPEC 03 §7.2 y SPEC 12 §11.1): sin `tinte`, `alergenos` ni `ingredientes`; ensalada mediana `porcionFija { 150, "g", 300 }` y grande `{ 300, "g", 500 }` con `precioPor100Centimos: null`; bebidas por 100 ml. `DATOS_PAGO_DEMO` con `id`/`tipo` (`yape` y `plin` `billetera`, `transferencia`). Perfil de Carlos con `datosIniciales.telefono: "987000001"` |
| `reglas/alergias.ts` | Se borra |
| `reglas/catalogo-menu.ts` | `opcionesSeguras`, `exigirOpcion` y `resolverEleccion` dejan de recibir `alergias`: todas las opciones del menú, validando solo el tipo (SPEC 12 §4.5). `carbohidratoBase` = primer carbohidrato del menú |
| `calculos/porcion.ts` | `precioDeCantidad(item, cantidad)` usa `porcionFija.precioCentimos` si existe; cantidades de §4.4 de la SPEC 12 (porción fija primero; bebida `porcionBebidaMl`; ensalada sin porción fija 150 g) |
| `handlers/menu.ts` | Sin `perfil.alergias` |
| `handlers/entrega.ts` | `obtenerConfig()` devuelve `horaInicioPedidos` e `inmediata`, sin `ignorarHorarioDemo` |
| `reglas/horario-pedidos.ts` | `estanAbiertosLosPedidos` = `ignorarHorarioDemo \|\| (horaInicio ≤ ahora < horaLimite)` |
| `handlers/pagos.ts` | `DatosPagoDto` nuevo |
| `handlers/pedidos.ts` | Quita la validación de alérgenos (línea 84); `metodoPago` = id de un método activo (si no, 422 `REGLA_NEGOCIO` "Elige un método de pago disponible."); responde `metodoPago: { id, nombre }` y `motivoRechazo: null`; acepta `franjaId: "inmediata"` si `configuracion.inmediata` no es `null` (franja `{ id: "inmediata", inicio: ahora, fin: ahora + maximoMin }`, tope `23:59`); `notaCocina` con `<` o `>` → 422. Nuevo `reenviarComprobante(id, { origen, comprobante })` con las reglas y mensajes de la SPEC 13 §4.2 y §6.4 |
| `handlers/perfil.ts` | `guardarDatosIniciales` exige y guarda `telefono` |
| `index.ts` | `servidorMock.pedidos.reenviarComprobante` |
| `tests/**` | Números de la porción recalculados con la SPEC 12 §11.2 fila "Carlos de la semilla": seco + arroz + chicha + ensalada mediana = 350 g · 265 g · 250 ml · 150 g, 867 kcal, 4180 céntimos. Pruebas nuevas del reenvío (rechazado de hoy → 200 con `estadoPago: "por_confirmar"`; confirmado → 409 "Tu pago no necesita una nueva captura."; de ayer → 409 "Solo puedes reenviar la captura del pedido de hoy."; ajeno o inexistente → 404 "El pedido no existe.") |

## 4 · Dominio (Fase 2a · cambios mínimos por las decisiones del dueño)

Regla: el dominio solo cambia donde una decisión lo obliga. Los cálculos siguen en el servidor.

### 4.1 `menu`

| Archivo | Cambio |
|---|---|
| `dominio/plato.ts` | Se quitan `TINTES_PLATO`, `TintePlato`, `tinte`, `alergenos` e `ingredientes` del tipo `ItemMenu` y de `esquemaItemMenu`. `precioPor100Centimos: number \| null`. Se agrega `porcionFija: PorcionFija \| null` con `PorcionFija = { cantidad: number; unidad: "g" \| "ml"; precioCentimos: number }` y su esquema (`cantidad` 1–5000, `precioCentimos` ≥ 1). `esquemaItemMenu` lleva el mismo `refine` de coherencia de §3.4 |
| `dominio/reglas-alergias.ts` | **Se borra** |
| `dominio/error-plato.ts` | **Se borra** (`PlatoNoDisponible`) |
| `dominio/menu-del-dia.ts` | `PlatoEnMenu` pasa a ser `Plato` (sin `disponible` ni `alergenosEncontrados`); `MenuConDisponibilidad` se renombra `MenuConPlatos` con `platos: Plato[]` |
| `dominio/reglas-menu.ts` | Sin cambios: `crearNotaCocina(noMeGusta)` sigue precargando la nota ("Preparar sin cebolla.") |

### 4.2 `perfil`

| Archivo | Cambio |
|---|---|
| `dominio/datos-iniciales.ts` | `DatosIniciales` + `telefono: string`; `esquemaDatosIniciales` + `telefono: z.string().regex(/^9\d{8}$/)`; `ErrorDatosIniciales` + `"falta_telefono" \| "telefono_invalido"`; `validarDatosIniciales(entrada: { anioNacimiento; sexo; telefono: string })` normaliza con `telefono.replace(/\s+/g, "")` y valida después del sexo |
| `infraestructura/mappers/mapeador-perfil.ts` | `aDatosInicialesDto` incluye `telefono` |

### 4.3 `pago`

| Archivo | Cambio |
|---|---|
| `dominio/metodo-pago.ts` | Se borran `METODOS_PAGO`, `esMetodoPago` y el enum. `MetodoPago` pasa a `string` (id de método activo, `^[a-z0-9:-]{1,40}$`). `DatosMetodo` = unión por `tipo` (`"billetera"` con `numero`, `titular`; `"transferencia"` con `banco`, `cuenta`, `cci`, `razonSocial`), todos con `id`, `titulo`, `descripcion` (0–160). `esquemaDatosPago.metodos` 1–10. `datosDelMetodo(datos, id)` busca por `id` |
| `dominio/pedido-confirmado.ts` | `PedidoConfirmado.metodo` pasa a `{ id: string; nombre: string }`; `SolicitudConfirmacion.metodo` sigue siendo el id |
| `dominio/repositorio-pagos.ts` | `confirmarPedido(solicitud: SolicitudConfirmacion, archivo: ArchivoLocal): Promise<PedidoConfirmado>` (el binario viaja aparte del DTO; `ArchivoLocal` ya existe en `dominio/lector-archivos.ts`) |
| `aplicacion/confirmar-pedido.ts` | `PedidoConfirmacion` + `archivo: ArchivoLocal \| null`; si falta, `"comprobante"` en `faltantes`. Pasa `archivo` al puerto |

### 4.4 `pedido`

| Archivo | Cambio |
|---|---|
| `dominio/config-entrega.ts` | `ConfigEntrega` + `horaInicioPedidos: string` + `inmediata: EntregaInmediata \| null` (`{ minimoMin, maximoMin }`); se quita `ignorarHorarioDemo`. `esquemaLocalRecojo.direccion` 1–160 |
| `dominio/franja-inmediata.ts` (nuevo) | `ID_FRANJA_INMEDIATA = "inmediata"`; `esFranjaInmediata(id)`; `franjasDisponibles(config): OpcionFranja[]` donde `OpcionFranja = { tipo: "rango"; franja: Franja } \| { tipo: "inmediata"; id: "inmediata"; minimoMin; maximoMin }`; la inmediata va primero si `config.inmediata !== null` |
| `dominio/reglas-pedido.ts` | `elegirFranja(pedido, franjaId, config: Pick<ConfigEntrega, "franjas" \| "inmediata">)` acepta `"inmediata"` solo si `config.inmediata !== null` (si no, `FranjaNoDisponible`). `franjaElegida(pedido, config)` devuelve `OpcionFranja \| null` |
| `dominio/horario-pedidos.ts` (nuevo) | `motivoCierre(ahora: Date, horaInicio: string, horaLimite: string): "antes_de_abrir" \| "despues_de_cerrar"` con `ahoraEnLima`; solo decide el texto, no si está abierto (eso lo dice `pedidosAbiertos` del servidor) |
| `dominio/pedido-en-curso.ts` | `PlatoPedido` sin `tinte`. Nuevo `esquemaPedidoPersistido` = `esquemaPedidoEnCurso` sin `plato.notaCocina` (la nota no se guarda) |
| `aplicacion/elegir-franja.ts` | Recibe `config` en lugar de `franjas` |
| `infraestructura/stores/pedido.store.ts` | **Borrador en `sessionStorage`**, clave `ambrosia:pedido:v3` (§4.4.1). Al iniciar borra la clave vieja `ambrosia:pedido:v2` de `localStorage` |
| `shared/infraestructura/local-storage.ts` | `crearAlmacenamientoValidado(clave, esquema, { almacen: "local" \| "sesion" })`, por defecto `"local"` (la sesión no cambia) |

#### 4.4.1 Decisión: el borrador del pedido pasa a `sessionStorage` y sin nota de cocina

Hoy `ambrosia:pedido:v2` vive en `localStorage` con el plato, las opciones, la entrega, la franja y `notaCocina`. La nota se precarga con el "no me gusta" del perfil ("Preparar sin cebolla.") y el cliente puede escribir en ella datos de salud ("soy celíaco"). En `localStorage` eso queda en el equipo sin plazo, también en uno compartido y después de cerrar la sesión (Ley N.° 29733: minimización y plazo de conservación).

Decisión:
- El borrador se guarda en `sessionStorage` (`ambrosia:pedido:v3`): sobrevive a recargar y a ir y volver de `/pago`, pero muere al cerrar la pestaña. Sigue caducando al cambiar el día en Lima y se valida con Zod al leer.
- `notaCocina` **no se persiste**: vive solo en memoria del store. Al rehidratar, el store la deja en `""` y `/plato/[id]` y `/pago` la vuelven a precargar con `crearNotaCocina(perfil.noMeGusta)`. Lo que el cliente escribió a mano se pierde al recargar; el resumen de pago muestra la nota antes de confirmar para que la revise.
- `useCerrarSesion` y el oyente de `NO_AUTENTICADO` vacían el borrador (`vaciarPedido`) además de la sesión.
- Lo que queda guardado (ids del plato y de las opciones, cubiertos, tipo de entrega, franja, nombre, kcal, precio y gramos) no identifica a la persona ni es dato de salud.
- `ambrosia:pedido:v2` se borra de `localStorage` una vez al iniciar el store.

Pruebas (`pedido/tests/infraestructura/pedido-store.test.ts`): lo guardado está en `sessionStorage` y no en `localStorage`; el JSON guardado no contiene `notaCocina`; al rehidratar la nota vale `""`; una clave `ambrosia:pedido:v2` en `localStorage` desaparece al iniciar; cerrar sesión deja `sessionStorage` sin la clave. `vitest.setup.ts` suma el polyfill de `sessionStorage` si jsdom no lo trae limpio entre pruebas.

### 4.5 `seguimiento`

| Archivo | Cambio |
|---|---|
| `dominio/pedido-activo.ts` | `PedidoActivo` + `pago: { estado: "por_confirmar" \| "confirmado" \| "rechazado"; motivoRechazo: string \| null; metodo: string }`; `franja` + `inmediata: boolean` (para la etiqueta) |
| `dominio/reglas-seguimiento.ts` | `puedeReenviarComprobante(pedido, hoy)` = `estado === "recibido" && pago.estado === "rechazado" && dia === hoy` (misma regla que `reenvio-comprobante.ts` del backend, SPEC 13 §4.2) |
| `dominio/comprobante-reenvio.ts` (nuevo) | `ComprobanteReenvio = { origen: "captura_pago" \| "foto_historial"; nombre; tipo; tamanoBytes }`, `crearComprobanteReenvio(archivo, origen)` con `validarImagen` de `@/shared/utils/image-file` y `ErrorComprobanteReenvio(motivo)` |
| `dominio/lector-archivos.ts` (nuevo) | Copia del puerto de `pago` (`ArchivoLocal`, `LectorArchivos<A>`), como ya hace `legal` |
| `dominio/repositorio-seguimiento.ts` | + `reenviarComprobante(pedidoId: string, comprobante: ComprobanteReenvio, archivo: ArchivoLocal): Promise<PedidoActivo>` |
| `dominio/errores-seguimiento.ts` (nuevo) | `PagoNoRequiereCaptura` (409 "Tu pago no necesita una nueva captura.") y `PedidoDeOtroDia` (409 "Solo puedes reenviar la captura del pedido de hoy.") |

### 4.6 `legal`

| Archivo | Cambio |
|---|---|
| `dominio/repositorio-reclamaciones.ts` | `registrar(hoja, adjuntos: AdjuntoConArchivo[])` con `AdjuntoConArchivo = { metadatos: AdjuntoReclamacion; archivo: ArchivoLocal }` (SPEC 17 §10.3) |
| `aplicacion/registrar-reclamacion.ts` | Recibe `AdjuntoConArchivo[]`; valida `metadatos` igual que hoy |

### 4.7 `autenticacion`

| Archivo | Cambio |
|---|---|
| `dominio/proveedor-sesion.ts` | `iniciarConGoogle(credencialGoogle: string): Promise<Sesion>` (R5) |
| `aplicacion/iniciar-sesion-con-google.ts` | `iniciarSesionConGoogle(proveedor, credencial)`; credencial vacía → `ErrorValidacion` sin llamar al puerto |
| `dominio/sesion.ts` | `estaVigente` se conserva para el mock, pero ninguna guarda la usa para cerrar la sesión (SPEC 05 §10: la verdad es `GET /sesion`) |

### 4.8 `notificaciones`

| Archivo | Cambio |
|---|---|
| `dominio/notificacion.ts` | `pagosNuevos(anteriores, actuales): Notificacion[]` = notificaciones `tipo === "pago"` no leídas que no estaban en `anteriores` |

## 5 · Casos de uso y pantallas (Fase 2b)

Cada fila trae sus textos (siempre en `<modulo>.textos.ts`) y sus pruebas. Estilos solo del tema; íconos de Lucide.

### 5.1 Menú: sin regla de alergias, foto real y porción fija

| Capa | Archivo | Cambio |
|---|---|---|
| aplicación | `aplicacion/obtener-menu-del-dia.ts` | `obtenerMenuDelDia(repositorio, dia)`: sin `alergias`; devuelve `{ ...menu, platos: items.filter(esPlato) }` |
| aplicación | `aplicacion/obtener-detalle-plato.ts` | Sin `alergias` ni `PlatoNoDisponible`; solo `noMeGusta` para la nota |
| componentes | `componentes/tarjeta-menu-no-disponible.tsx` | **Se borra**; `pantalla-inicio.tsx` (líneas 21 y 51) pinta siempre `TarjetaMenu` |
| componentes | `componentes/pantalla-detalle-plato.tsx` | Quitar el import de `PlatoNoDisponible` (línea 25) y la rama de las líneas 142–148 |
| componentes | `componentes/foto-plato.tsx` | Quitar `TINTES`, `tintesPorClave` y la prop `tinte`; un solo `TINTE_POR_DEFECTO` del tema. Sigue con `ImagenConRespaldo` (`next/image`) y `fotoUrl` |
| componentes | `componentes/menu.textos.ts` | Quitar `menu.noDisponible` (línea 24) y `detalle.noDisponible` (líneas 78–81) |
| componentes | `componentes/lista-componentes-porcion.tsx` y `cuadros-porcion.tsx` | Con porción fija se muestra "Ensalada mediana · 150 g · S/ 3.00"; la bebida "Chicha morada · 250 ml · S/ 4.00". El componente solo pinta lo que trae `PorcionDto` |
| componentes | `hooks/use-menu-del-dia.ts`, `hooks/use-detalle-plato.ts`, `hooks/claves-consulta.ts` | Las alergias salen de la clave y de los parámetros: `["menu", dia]` y `["menu", "plato", id]` |
| estilos | `src/styles/tokens/colors.ts` y `styles/index.ts` | Se quitan los tintes por plato (`secoDePollo`, `pescadoALaPlancha`, `lomoSaltado`, `ensaladaCesar`) si nadie más los usa; queda uno de respaldo |
| otros módulos | `pedido/componentes/plato-agregado.ts` (línea 16) | Sin `tinte` |
| textos de ayuda y legales | `ayuda/componentes/ayuda.textos.ts:25`, `legal/componentes/contenido/terminos.ts:133`, `legal/componentes/contenido/privacidad.ts:90` y sus fuentes `legal/*.md` | Dicen que la plataforma no deja pedir platos con alergias. Texto nuevo propuesto: "Tus **alergias** viajan con tu pedido para que la cocina las tenga en cuenta. Avísanos siempre si tu alergia es severa." Las pruebas de `legal` comparan `contenido/*.ts` con `legal/*.md`: se cambian juntos. **Revisión del abogado antes de publicar** (CEREBRO §12 #8) |

Pruebas: se borra `tests/dominio/reglas-menu.test.ts` en su parte de alergias; `tests/fakes/repositorio-menu-fake.ts` sin alérgenos ni tintes y con una ensalada de porción fija; `tests/componentes/pantallas-menu.test.tsx`: (a) un plato con un ingrediente que coincide con "Lechuga" se ve y se puede pedir; (b) con `fotoUrl` se pinta `<img>` con `alt` = nombre; sin foto, el ícono de la categoría; (c) el detalle muestra "150 g" y "S/ 3.00" para la ensalada mediana.

### 5.2 Perfil: celular obligatorio

| Archivo | Cambio |
|---|---|
| `aplicacion/completar-perfil.ts` y `editar-datos-iniciales.ts` | Reciben y validan `telefono` con `validarDatosIniciales` |
| `componentes/campos-datos-iniciales.tsx` | + `telefono: string` y `onCambiarTelefono`; `CampoTexto` "Celular" con `inputMode="numeric"`, `autoComplete="tel-national"`, `maxLength={9}` y ayuda |
| `componentes/pantalla-completar-perfil.tsx` | Estado `telefono`; error en el campo con `mensaje-error-datos-iniciales.ts` |
| `componentes/tarjeta-datos-iniciales.tsx` | Muestra "Celular · 987 000 001" (agrupado de 3 en 3) y lo edita |
| `componentes/perfil.textos.ts` | `completar.telefono: "Tu celular"`, `completar.telefonoAyuda: "Lo usamos solo para coordinar la entrega de tu pedido."`, `datosIniciales.telefono: "Celular"`, errores `falta_telefono: "Escribe tu celular."`, `telefono_invalido: "Escribe un celular de 9 dígitos que empiece con 9."` |
| `componentes/requiere-perfil-completo.tsx` | Sin cambios: un perfil sin teléfono llega con `datosIniciales: null` |

Pruebas: dominio (`"987000001"` válido; `"987 000 001"` se normaliza; `"887000001"` → `telefono_invalido`; vacío → `falta_telefono`); aplicación con fake; componente: no se puede enviar "Completa tu perfil" sin celular y el error se anuncia en el campo; `/perfil` muestra y guarda el celular. El contrato de `RepositorioPerfil` (§11) guarda y relee el teléfono.

### 5.3 Pago: métodos dinámicos

| Archivo | Cambio |
|---|---|
| `componentes/selector-metodo-pago.tsx` | `key` y `valor` = `metodo.id`; sin `esMetodoPago`: `alCambiar(id)` solo si el id está en `metodos` |
| `componentes/datos-para-pagar.tsx` | Rama por `metodo.tipo` (líneas 44 y 52) en lugar de `metodo.clave` |
| `componentes/pago.textos.ts` | Se borra `NOMBRES_METODO` (líneas 4–8). `datos.instruccion` pasa a `{ billetera: (titulo, total) => \`Paga ${total} con ${titulo} a este número\`, transferencia: (total) => \`Transfiere ${total} a esta cuenta\` }`. `pagoMetodo(nombre: string) => \`${nombre.toLocaleUpperCase("es")} · POR CONFIRMAR\`` (línea 75). Se quita `demostracion` cuando `USAR_MOCKS` es `false` (los datos ya son reales) |
| `componentes/resumen-pago.tsx` | `metodo: string \| null` y su `titulo` desde `DatosPago` |
| `componentes/pantalla-pago.tsx` | `useState<string \| null>`; pasa el `File` de la captura (`use-captura.ts`) a `confirmarPedido` |
| `componentes/hooks/use-confirmar-pedido.ts` | Recibe `{ ..., archivo: File \| null }` |

Pruebas: con 1, 3 y 10 métodos el selector muestra todos y el seleccionado; un método `billetera` llamado "Yape Empresa" muestra "Paga S/ 41.80 con Yape Empresa a este número"; `PedidoConfirmado.metodo.nombre` se muestra en mayúsculas.

### 5.4 Mi pedido: franja Inmediata y hora de apertura

| Archivo | Cambio |
|---|---|
| `componentes/selector-franja.tsx` | Opciones de `franjasDisponibles(config)`; la inmediata con etiqueta "Inmediata (35–45 min)" y valor `"inmediata"` |
| `componentes/resumen-pedido.tsx`, `pago/componentes/resumen-pago.tsx` | Etiqueta de la franja elegida: rango o "Inmediata (35–45 min)" |
| `componentes/pedidos-cerrados.tsx` | Pasa `horaInicio` y `motivo` (`motivoCierre(ahoraEnLima(), …)`) al aviso del menú |
| `menu/componentes/pedidos-cerrados.tsx` | Props opcionales `horaInicio?` y `motivo?`; con `"antes_de_abrir"` dice "Abrimos los pedidos de hoy a las {hora}." (sin ellas, el texto actual) |
| `pedido.textos.ts` | `franjas.inmediata: (minimo, maximo) => \`Inmediata (${minimo}–${maximo} min)\`` |
| `menu.textos.ts` | `cerrados.antesDeAbrir: (hora) => \`Abrimos los pedidos de hoy a las ${hora}.\`` |

`MenuDelDiaDto` no trae `horaInicioPedidos` (SPEC 12 §6.2), así que la pantalla de inicio sigue con el texto actual; el aviso con hora de apertura solo sale en Mi pedido (§13).

Pruebas: dominio (`franjasDisponibles` con y sin inmediata; `elegirFranja("inmediata")` con `inmediata: null` → `FranjaNoDisponible`; `motivoCierre` a las 07:30 con apertura 08:00 → `antes_de_abrir`, a las 11:05 con límite 11:00 → `despues_de_cerrar`); componente: la opción inmediata aparece primero y llega a `POST /pedidos` como `franjaId: "inmediata"`.

### 5.5 Seguimiento: estado del pago y reenvío de la captura

| Archivo | Cambio |
|---|---|
| `aplicacion/reenviar-comprobante.ts` (nuevo) | `reenviarComprobante(repositorio, lector, { pedido, archivo, origen, hoy })`: si `!puedeReenviarComprobante(pedido, hoy)` lanza `PagoNoRequiereCaptura`; lee la cabecera con el lector; `crearComprobanteReenvio`; llama al puerto |
| `infraestructura/fabrica-lector-archivos.ts` y `navegador/lector-archivos-navegador.ts` (nuevos) | Igual que en `pago` |
| `componentes/tarjeta-pago-rechazado.tsx` (nuevo) | Se muestra si `pago.estado === "rechazado"`: título, motivo (si hay), selector de imagen (`accept="image/png,image/jpeg,image/webp"`), casilla "No pude hacer la captura" (origen `foto_historial`), vista previa con `URL.createObjectURL`/`revokeObjectURL` y botón "Enviar captura". Errores del servidor (`ARCHIVO_INVALIDO`, 409, 429) en el campo |
| `componentes/hooks/use-reenviar-comprobante.ts` (nuevo) | `useMutation`; al éxito `setQueryData(clavesSeguimiento.activo, pedido)`, invalida `CLAVE_PEDIDOS` y muestra el aviso |
| `componentes/resumen-pedido-activo.tsx` | Fila "Pago" con `estadoPago`: "Por confirmar", "Confirmado" o "Rechazado" |
| `componentes/pantalla-seguimiento.tsx` | Monta `TarjetaPagoRechazado` arriba de los pasos |
| `componentes/seguimiento.textos.ts` | `pago.titulo: "Pago"`, `pago.estados: { por_confirmar: "Por confirmar", confirmado: "Confirmado", rechazado: "Rechazado" }`, `rechazado.titulo: "No pudimos confirmar tu pago"`, `rechazado.motivo: (motivo) => \`Motivo: ${motivo}\``, `rechazado.instruccion: "Vuelve a subir tu captura para que la revisemos."`, `rechazado.sinCaptura: "No pude hacer la captura"`, `rechazado.enviar: "Enviar captura"`, `rechazado.enviada: "Recibimos tu nueva captura. La revisamos en unos minutos."` |
| `componentes/hooks/use-pedido-activo.ts` | Se quita el `// TODO:` de la línea 13; el sondeo de 15 s se mantiene (SPEC 13 §7.7). Se sigue sondeando también si `pago.estado === "rechazado"` |

Pruebas: dominio (`puedeReenviarComprobante` con las 4 combinaciones); aplicación con fakes (rechazado de hoy → llama al puerto; confirmado → `PagoNoRequiereCaptura` sin llamar; imagen `.exe` → `ErrorComprobanteReenvio`); componente: con un pedido rechazado con motivo "El monto no coincide." se ve el motivo, se sube una PNG, el botón envía y la tarjeta desaparece al volver `por_confirmar`.

### 5.6 Notificaciones de pago

| Archivo | Cambio |
|---|---|
| `componentes/ventana-notificaciones.tsx` | Ícono por tipo: `pedido` `ShoppingBag`, `pago` `CreditCard`, `menu` `UtensilsCrossed`, `general` `Bell`. Las de tipo `pago` y `pedido` llevan el enlace "Ver mi pedido" a `RUTAS.seguimiento` |
| `componentes/hooks/use-notificaciones.ts` | Si `pagosNuevos(anterior, actual).length > 0`, invalida `CLAVE_PEDIDOS` (`@/shared/config/query-keys`): el seguimiento ve el rechazo sin esperar su sondeo |
| `componentes/notificaciones.textos.ts` | `verPedido: "Ver mi pedido"` |

Pruebas: con una notificación "No pudimos confirmar tu pago" no leída aparece el ícono de pago y el enlace; al llegar una nueva de pago se invalida `["pedidos"]` (espía en el `QueryClient`).

## 6 · Endpoints (lo que consume la web)

Todas las rutas van a `/api/v1` del mismo origen (R1). Errores comunes: 401 `NO_AUTENTICADO` (cierra la sesión), 401 `TOKEN_VENCIDO` (lo resuelve el cliente HTTP), 403 `SIN_PERMISO`, 403 `CSRF_INVALIDO`, 429 `DEMASIADOS_INTENTOS`, 503 `SERVICIO_NO_DISPONIBLE`.

| Puerto · método | Método y ruta | 404 → `null` | Errores que la web traduce | Spec |
|---|---|---|---|---|
| `ProveedorSesion.iniciarConGoogle(credencial)` | `POST /sesion/google` | — | 401 `CREDENCIALES_INVALIDAS` (mensaje en la pantalla), 503 | 05 |
| `ProveedorSesion.obtenerSesion()` | `GET /sesion` | 401 `NO_AUTENTICADO` y 403 → `null` | — | 05 |
| `ProveedorSesion.cerrarSesion()` | `DELETE /sesion` | — | siempre 204 | 05 |
| `RepositorioPerfil.obtener()` | `GET /me/perfil` | — | — | 09 |
| `.agregarAlergia(n)` / `.agregarNoMeGusta(n)` | `POST /me/perfil/alergias` · `/no-me-gusta` `{ nombre }` | — | 409 → `ErrorIngrediente("duplicado")`, 422 `REGLA_NEGOCIO` → `"limite"`, 422 → `"invalido"` | 09 |
| `.quitarAlergia(n)` / `.quitarNoMeGusta(n)` | `DELETE /me/perfil/alergias/{nombre}` · `/no-me-gusta/{nombre}` (con `encodeURIComponent`) | — | 404 → `ErrorNoEncontrado` | 09 |
| `.guardarDatosIniciales(d)` | `PUT /me/perfil/datos-iniciales` | — | 422 con `campos.telefono` | 09 |
| `.registrarConsentimiento(r)` | `POST /me/perfil/consentimientos` | — | 409 versión no vigente | 09 |
| `RepositorioPlanCalorico.obtener()` | `GET /me/plan-calorico` | sí | — | 10 |
| `RepositorioControlDiario.obtenerDelDia(dia)` | `GET /me/control-diario?fecha={dia}` | sí | — | 10 |
| `ServicioAsistente.iniciar(contexto, hora)` | `POST /chat/init` `{ contexto, clientTime }` | — | — | 11 |
| `.enviarMensaje(p)` | `POST /chat/message` `{ session_id, mensaje, estado, clientTime }` | — | — | 11 |
| `.cerrar(id)` | `POST /chat/sessions/{id}/close` | — | 404 se ignora | 11 |
| `RepositorioMenu.obtenerMenuDelDia(dia)` | `GET /menu/del-dia?fecha={dia}` | — | 422 `REGLA_NEGOCIO` | 12 |
| `.obtenerPlato(id)` | `GET /menu/platos/{id}` | — | 404 | 12 |
| `.calcularPorcion(id, o)` | `POST /menu/platos/{id}/porcion` | — | 409 sin control de hoy, 422 opción | 12 |
| `RepositorioEntrega.obtenerConfig()` | `GET /config/entrega` | — | — | 07 |
| `.obtenerDireccion()` | `GET /me/direccion-entrega` | sí | — | 09 |
| `.guardarDireccion(d)` | `PUT /me/direccion-entrega` | — | 422 fuera de zona | 09 |
| `.buscarDireccionDePunto(c)` | `GET /geo/direccion?lat={lat}&lng={lng}` | — | 429, 503 → la pantalla sigue con el pin y el campo vacío | 09 |
| `RepositorioPagos.obtenerDatosPago()` | `GET /pagos/datos` | — | — | 07 |
| `.confirmarPedido(s, archivo)` | `POST /pedidos` multipart `datos` + `comprobante`, cabecera `Idempotency-Key` | — | 409 `PEDIDO_YA_EXISTE` → `PedidoYaExiste`, 422 `PEDIDOS_CERRADOS` → `PedidosCerradosHoy`, 422 `ARCHIVO_INVALIDO` → error en la captura | 13 |
| `RepositorioSeguimiento.obtenerActivo()` | `GET /me/pedidos/activo` | sí | — | 13 |
| `.reenviarComprobante(id, c, archivo)` | `POST /me/pedidos/{id}/comprobante` multipart `origen` + `comprobante` | — | 409 (dos mensajes) → errores de §4.5, 422 `ARCHIVO_INVALIDO`, 404 | 13 |
| `RepositorioHistorial.listarPorMes(mes)` | `GET /me/pedidos?mes={mes}` | — | — | 13 |
| `RepositorioNotificaciones.listar()` | `GET /me/notificaciones` | — | — | 13 |
| `.marcarLeida(id)` | `POST /me/notificaciones/{id}/leida` | — | 404 | 13 |
| `RepositorioReclamaciones.registrar(h, a)` | `POST /reclamaciones` multipart `hoja` + `adjuntos` (0–3, en el orden de `hoja.adjuntos`), `credentials: "omit"`, sin `X-CSRF-Token` | — | 422 `ARCHIVO_INVALIDO` en `adjuntos.<i>`, 429 con el texto del servidor | 17 |
| `.obtenerProveedor()` | `GET /config/proveedor` | — | — | 07 |
| (cliente HTTP) | `POST /auth/refresh` | — | 401 → `NO_AUTENTICADO` | 04 |
| (métricas) | `POST /metricas-web` con `sendBeacon` | — | — | 02, 18 |

## 7 · Infraestructura

### 7.1 Fase 3 · Cliente HTTP (`src/shared/infraestructura/http/http-client.ts`)

Interfaz nueva:

```ts
export type MetodoHttp = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface PeticionHttp {
  metodo?: MetodoHttp;
  ruta: string;
  cuerpo?: unknown;
  signal?: AbortSignal;
  tiempoLimiteMs?: number;
  claveIdempotencia?: string;
  credenciales?: "include" | "omit";
  sinCsrf?: boolean;
}

export interface OpcionesClienteHttp {
  urlBase: string;
  fetch?: typeof fetch;
  tiempoLimiteMs?: number;
  reintentos?: number;
  leerCookie?: (nombre: string) => string | null;
  rutaRefresco?: string;
}

export interface ClienteHttp {
  pedir(peticion: PeticionHttp): Promise<unknown>;
}
```

Comportamiento (cada punto con su prueba en `src/shared/tests/infraestructura/http-client.test.ts`, con un `fetch` falso):

| # | Regla | Prueba |
|---|---|---|
| 1 | `credentials: "include"` por defecto; `"omit"` si la petición lo pide | `fetch` recibe `credentials` correcto |
| 2 | **CSRF**: en `POST`, `PUT`, `PATCH` y `DELETE` envía `X-CSRF-Token` con `leerCookie("csrf_token")`; si no hay cookie, con el último `X-CSRF-Token` recibido en una respuesta; nunca en `GET`; nunca con `sinCsrf` | Con cookie `abc.firma` → cabecera `abc.firma`; sin cookie y con una respuesta previa que trajo `X-CSRF-Token: xyz` → `xyz`; `GET` sin cabecera |
| 3 | **JSON**: cuerpo que no es `FormData` → `JSON.stringify` y `Content-Type: application/json` | — |
| 4 | **Multipart**: `cuerpo instanceof FormData` → se envía tal cual y **sin** `Content-Type` (el navegador pone el `boundary`) | La cabecera `Content-Type` no existe |
| 5 | **Refresh único**: ante 401 con `codigo === "TOKEN_VENCIDO"`, llama a `POST {urlBase}/auth/refresh` (sin cuerpo, `credentials: "include"`, sin CSRF) y repite la petición original **una vez**. Una sola promesa compartida entre peticiones concurrentes (`let refresco: Promise<void> \| null`), que se limpia en `finally` | 3 peticiones a la vez con 401 `TOKEN_VENCIDO` → 1 sola llamada a `/auth/refresh` y 3 repeticiones |
| 6 | Si el refresh falla (cualquier error o no-2xx), se lanza `ErrorHttp(401, "NO_AUTENTICADO", "Tu sesión terminó. Vuelve a ingresar.")` sin repetir | Refresh 401 → la petición original rechaza con `NO_AUTENTICADO` |
| 7 | Una repetición que vuelve a dar `TOKEN_VENCIDO` no refresca otra vez: se trata como `NO_AUTENTICADO` | Sin bucles |
| 8 | **Reintentos**: `GET` se reintenta 1 vez ante `ErrorRed` o 5xx (como hoy). `POST`/`PUT`/`PATCH`/`DELETE` **solo** si traen `claveIdempotencia`; en ese caso se envía `Idempotency-Key` en cada intento | `POST` sin clave con 503 → 1 llamada; con clave → 2 llamadas con la misma cabecera |
| 9 | Tiempo límite: 15 s por defecto (`TIEMPO_LIMITE_MS`); las peticiones multipart usan `TIEMPO_LIMITE_SUBIDA_MS = 60_000` | `ErrorRed` con `TIEMPO_AGOTADO` |
| 10 | `204` o cuerpo vacío → `null` | — |
| 11 | Error sin forma `{ estado, codigo, mensaje }` → `ErrorHttp(status, "INTERNO", statusText)` (como hoy) | — |
| 12 | Se quita el `// TODO:` de la línea 77 | — |

Archivos nuevos en `src/shared/infraestructura/http/`:

| Archivo | Contenido |
|---|---|
| `cookies.ts` | `leerCookieDelNavegador(nombre)`: lee `document.cookie`, `decodeURIComponent`; `null` en el servidor |
| `route-template.ts` | `rellenarRuta(plantilla, valores)`: reemplaza `{clave}` con `encodeURIComponent(valor)`; lanza `Error` si falta una clave o queda una sin reemplazar |
| `api-client.ts` | `obtenerClienteApi()`: instancia única y perezosa de `crearClienteHttp({ urlBase: env.urlApi, leerCookie: leerCookieDelNavegador })` |

`con-errores-de-dominio.ts` cambia en `traducirError`:

| Estado y código | Antes | Después |
|---|---|---|
| 401 `NO_AUTENTICADO` | `ErrorNoAutenticado` | igual |
| 401 otro código (`CREDENCIALES_INVALIDAS`) | `ErrorNoAutenticado` (cerraba la sesión) | `ErrorAplicacion(codigo, mensaje)` |
| 409 | `ErrorConflicto` | igual; el código original sigue en `cause.codigo` (lo usa el mapeador de errores de pago) |
| 422 | `ErrorValidacion` con `codigo` y `campos` | igual |
| 403, 429, 503 | `ErrorAplicacion(codigo)` | igual; `ErrorAplicacion` suma `campos?` para leer `reintentarEn` |

### 7.2 Fase 3 · Mismo origen, `rewrites` y variables (R1, R2)

`next.config.ts`:

```ts
const envServidor = validarEnvServidor({
  URL_CDN: process.env.URL_CDN,
  URL_BACKEND: process.env.URL_BACKEND,
});

const nextConfig: NextConfig = {
  async rewrites() {
    if (!envServidor.urlBackend) return [];
    return [
      {
        source: `${PREFIJO_API}/:ruta*`,
        destination: `${envServidor.urlBackend}${PREFIJO_API}/:ruta*`,
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: UN_DIA_S,
    remotePatterns: origenesFotos.map(patronRemoto),
    dangerouslyAllowLocalIP: esDesarrollo,
  },
};
```

- `origenesFotos` sale solo de `NEXT_PUBLIC_URL_FOTOS` (ya no de `NEXT_PUBLIC_URL_API`, que ahora es relativa). En desarrollo vale `http://localhost:4000/api/v1/archivos` (igual que `ARCHIVOS_URL_PUBLICA` del backend, SPEC 01 §… y SPEC 02 §6.8). El navegador solo pide `/_next/image?url=…` a su propio origen; el optimizador de Next descarga la foto en el servidor. `dangerouslyAllowLocalIP` solo en desarrollo, porque Next 16 bloquea por defecto optimizar imágenes de IP locales.
- `script dev` y `start` siguen en `-p 3004` (R2 corregida por el coordinador: cliente en `http://localhost:3004`, admin en `http://127.0.0.1:3005`). `CORS_ORIGENES` del backend en desarrollo incluye `http://localhost:3004`.
- Las cabeceras de seguridad fijas siguen en `headers()`, pero **la CSP se mueve a `src/proxy.ts`** (§7.5). `Cross-Origin-Opener-Policy` pasa de `same-origin` a `same-origin-allow-popups` (GIS abre una ventana emergente y con `same-origin` no puede devolver la credencial).

`src/shared/config/env.ts`:

| Variable | Antes | Después |
|---|---|---|
| `NEXT_PUBLIC_URL_API` | URL absoluta opcional, obligatoria sin mocks | Ruta relativa, por defecto `"/api/v1"`, regex `^\/[a-z0-9\/-]*[a-z0-9]$` |
| `NEXT_PUBLIC_URL_FOTOS` | URL segura opcional | Igual; obligatoria cuando `NEXT_PUBLIC_USAR_MOCKS=false` |
| `NEXT_PUBLIC_URL_METRICAS` | URL segura opcional | Ruta relativa `/api/v1/metricas-web` o URL segura (R3) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | no existe | `^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$`; obligatoria sin mocks; igual a `GOOGLE_CLIENT_ID` del backend; es pública |
| `URL_BACKEND` (servidor, `validarEnvServidor`) | no existe | `z.url()` con protocolo `http` o `https`, sin barra final; obligatoria cuando `NEXT_PUBLIC_USAR_MOCKS=false` (lo comprueba `next.config.ts` y falla el `build`) |
| `URL_CDN` | igual | igual |

`.env.example`:

```bash
NEXT_PUBLIC_USAR_MOCKS=true
NEXT_PUBLIC_RETRASO_MOCK_MS=300
NEXT_PUBLIC_ESCENARIO_MOCK=nuevo
NEXT_PUBLIC_URL_API=/api/v1
NEXT_PUBLIC_URL_FOTOS=http://localhost:4000/api/v1/archivos
NEXT_PUBLIC_URL_METRICAS=/api/v1/metricas-web
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
URL_BACKEND=http://localhost:4000
URL_CDN=
```

Pruebas en `src/shared/tests/config/env.test.ts`: `NEXT_PUBLIC_URL_API` vacía → `"/api/v1"`; `"https://api.x"` → error; sin mocks y sin `NEXT_PUBLIC_GOOGLE_CLIENT_ID` → error con su nombre; `URL_BACKEND="ftp://x"` → error.

### 7.3 Fase 4 · Adaptadores `http/`

Plantilla común de cada adaptador (`src/modulos/<modulo>/infraestructura/http/<puerto>-http.ts`):

```ts
import { ENDPOINTS } from "@/api";
import { obtenerClienteApi } from "@/shared/infraestructura/http/api-client";
import type { ClienteHttp } from "@/shared/infraestructura/http/http-client";
import { rellenarRuta } from "@/shared/infraestructura/http/route-template";
import { conErroresDeDominioAsync } from "@/shared/infraestructura/con-errores-de-dominio";
import { ErrorNoEncontrado } from "@/shared/infraestructura/errors";
import type { RepositorioPlanCalorico } from "../../dominio/repositorio-plan-calorico";
import { aPlanCalorico } from "../mappers/mapeador-plan";

export function crearRepositorioPlanCaloricoHttp(
  cliente: ClienteHttp = obtenerClienteApi(),
): RepositorioPlanCalorico {
  return {
    async obtener() {
      try {
        return await conErroresDeDominioAsync(async () =>
          aPlanCalorico(await cliente.pedir({ ruta: ENDPOINTS.planCalorico.obtener.ruta })),
        );
      } catch (error) {
        if (error instanceof ErrorNoEncontrado) return null;
        throw error;
      }
    },
  };
}
```

Reglas:
- **El mismo mapeador** que el mock (`mappers/`), que valida con el esquema Zod del contrato. Las rutas siempre de `ENDPOINTS` + `rellenarRuta`; nunca texto suelto.
- `conErroresDeDominioAsync` envuelve cada llamada. Los errores propios de un módulo (ingrediente, pago) se traducen en un **mapeador de errores compartido** por mock y http, que se saca del adaptador mock a `mappers/`.
- Sin `esperar()` (ese retraso es solo del mock).
- La fábrica:

```ts
import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioPlanCalorico } from "../dominio/repositorio-plan-calorico";
import { crearRepositorioPlanCaloricoHttp } from "./http/repositorio-plan-calorico-http";
import { crearRepositorioPlanCaloricoMock } from "./mocks/repositorio-plan-calorico-mock";

export function crearRepositorioPlanCalorico(): RepositorioPlanCalorico {
  return USAR_MOCKS ? crearRepositorioPlanCaloricoMock() : crearRepositorioPlanCaloricoHttp();
}
```

Adaptadores por módulo:

| Módulo | Archivo nuevo | Mapeador | Notas |
|---|---|---|---|
| `autenticacion` | `http/proveedor-sesion-http.ts` | `aSesion` | `obtenerSesion`: `ErrorNoAutenticado` o `ErrorAplicacion("SIN_PERMISO")` → `null`. `cerrarSesion`: errores de red se ignoran (la web limpia igual) |
| `perfil` | `http/repositorio-perfil-http.ts` | `aPerfil`, `aDatosInicialesDto`, `aRegistrarConsentimientoDto` | `mappers/mapeador-error-perfil.ts` (nuevo) con `aErrorIngrediente`, sacado de `mocks/repositorio-perfil-mock.ts` líneas 15–26 |
| `plan-calorico` | `http/repositorio-plan-calorico-http.ts` | `aPlanCalorico` | 404 → `null` |
| `control-diario` | `http/repositorio-control-diario-http.ts` | `aControlDiario` | 404 → `null`; la fábrica deja de devolver siempre el mock |
| `asistente-chat` | `http/servicio-asistente-http.ts` | `aRespuestaAsistente` | Cuerpos validados con `esquemaIniciarChatDto` y `esquemaEnviarMensajeChatDto` antes de enviar; `cerrar` ignora 404; sin reintentos de `POST`. La fábrica deja de devolver siempre el mock |
| `menu` | `http/repositorio-menu-http.ts` | `aMenuDelDia`, `aDetallePlato`, `aPorcion` | Cuerpo de la porción validado con `esquemaPedirPorcionDto` |
| `pedido` | `http/repositorio-entrega-http.ts` | `aConfigEntrega`, `aDireccion`, `aDireccionDePunto`, `aGuardarDireccionDto`, `aConsultaDireccionDePuntoDto` | `obtenerDireccion` 404 → `null`; `lat`/`lng` con `String(numero)` en la ruta |
| `pago` | `http/repositorio-pagos-http.ts` | `aDatosPago`, `aCrearPedidoDto`, `aPedidoConfirmado` | `mappers/mapeador-error-pago.ts` (nuevo) con `aErrorDePago` sacado del mock (líneas 11–29). Multipart en §7.3.1 |
| `seguimiento` | `http/repositorio-seguimiento-http.ts` | `aPedidoActivo` | `obtenerActivo` 404 → `null`. `reenviarComprobante` multipart; 409 con mensaje "Tu pago no necesita una nueva captura." → `PagoNoRequiereCaptura`, el otro 409 → `PedidoDeOtroDia` (`mappers/mapeador-error-seguimiento.ts`) |
| `historial-pedidos` | `http/repositorio-historial-http.ts` | `aPedidosDelMes` | — |
| `notificaciones` | `http/repositorio-notificaciones-http.ts` | `aNotificaciones`, `aNotificacion` | — |
| `legal` | `http/repositorio-reclamaciones-http.ts` | `aHojaReclamacionDto`, `aConstancia`, `aProveedor` | Multipart en §7.3.1; `credenciales: "omit"` y `sinCsrf: true` |

#### 7.3.1 Multipart y archivos

`src/shared/infraestructura/http/form-data.ts` (nuevo):

```ts
export function comoBlob(archivo: { readonly size: number; readonly type: string }): Blob {
  if (archivo instanceof Blob) return archivo;
  throw new TypeError("El archivo no es un Blob del navegador.");
}

export function nombreDeArchivo(archivo: unknown, porDefecto: string): string {
  return archivo instanceof File && archivo.name ? archivo.name : porDefecto;
}
```

`POST /pedidos` en `repositorio-pagos-http.ts`:

```ts
async confirmarPedido(solicitud, archivo) {
  const dto = aCrearPedidoDto(solicitud);
  const formulario = new FormData();
  formulario.append(PARTES_CREAR_PEDIDO.datos, JSON.stringify(dto));
  formulario.append(
    PARTES_CREAR_PEDIDO.comprobante,
    comoBlob(archivo),
    nombreDeArchivo(archivo, dto.comprobante.nombre),
  );
  try {
    return await conErroresDeDominioAsync(async () =>
      aPedidoConfirmado(
        await cliente.pedir({
          metodo: "POST",
          ruta: ENDPOINTS.pedidos.crear.ruta,
          cuerpo: formulario,
          claveIdempotencia: dto.claveIdempotencia,
        }),
      ),
    );
  } catch (error) {
    throw aErrorDePago(error);
  }
}
```

- `datos` va primero y el archivo después (el backend acepta cualquier orden, SPEC 13 §6.1).
- `Idempotency-Key` = `claveIdempotencia`, así el reintento de red es seguro (201 nuevo, 200 repetido).
- `POST /me/pedidos/{id}/comprobante`: partes `origen` (texto) y `comprobante`; sin clave de idempotencia (un segundo envío da 409 y la web vuelve a pedir el pedido activo, SPEC 13 §13).
- `POST /reclamaciones`: `hoja` = `JSON.stringify(aHojaReclamacionDto(hoja, adjuntos.map((a) => a.metadatos)))` y un `adjuntos` por archivo, en el mismo orden.
- Los componentes ya tienen el `File` (`use-captura.ts` en `pago`, `use-adjuntos.ts` en `legal`); lo pasan por el caso de uso hasta el puerto. Los lectores de archivos (`navegador/lector-archivos-navegador.ts`) no cambian: solo leen la cabecera para validar.
- En el mock, `archivo` se ignora (el mock solo guarda metadatos).

Pruebas de cada adaptador (`tests/infraestructura/<puerto>-http.test.ts`, `fetch` falso inyectado con `crearClienteHttp({ urlBase: "/api/v1", fetch })`): ruta y método exactos; cuerpo JSON o partes del `FormData`; 404 → `null` donde aplica; respuesta que no cumple el contrato → `ErrorAplicacion("RESPUESTA_INVALIDA")`; traducción de los errores de su fila en §6.

### 7.4 Fase 5 · Sesión real con Google Identity Services (R5)

| Archivo | Cambio |
|---|---|
| `autenticacion/infraestructura/navegador/identidad-google.ts` (nuevo) | Adaptador de `window.google.accounts.id`: tipo mínimo propio (`initialize`, `renderButton`, `cancel`), `inicializarIdentidadGoogle({ clientId, alCredencial })` con `ux_mode: "popup"`, `context: "signin"`, `auto_select: false`, `itp_support: true`; `pintarBotonGoogle(elemento, { ancho })` con `theme: "outline"`, `size: "large"`, `text: "continue_with"`, `shape: "pill"`, `locale: "es"`. La credencial se valida con `esquemaIniciarSesionGoogleDto` antes de entregarla |
| `autenticacion/infraestructura/fabrica-identidad-google.ts` (nuevo) | Devuelve el adaptador; en mock devuelve `null` |
| `autenticacion/componentes/boton-google-identidad.tsx` (nuevo, `"use client"`) | `<Script src="https://accounts.google.com/gsi/client" strategy="lazyOnload" nonce={nonce} onReady={…} />` y un `div` donde GIS pinta el botón. Mientras el script carga se ve `BotonGoogle` deshabilitado con "Conectando…" (mismo alto, sin salto) |
| `autenticacion/componentes/pantalla-ingreso.tsx` | `USAR_MOCKS ? <BotonGoogle onClick={() => iniciarSesion(CREDENCIAL_GOOGLE_MOCK)} /> : <BotonGoogleIdentidad alCredencial={iniciarSesion} />`. Muestra el `mensaje` de `CREDENCIALES_INVALIDAS` y de 503 sin cerrar nada |
| `autenticacion/componentes/hooks/use-iniciar-sesion.ts` | `iniciarSesion(credencial: string)` → `mutationFn: (credencial) => iniciarSesionConGoogle(proveedorSesion, credencial)`; `error` pasa a ser el mensaje (texto del servidor o `textos.formulario.errorGenerico`) |
| `autenticacion/infraestructura/mocks/proveedor-sesion-mock.ts` | `iniciarConGoogle(credencial)` reenvía la credencial; se quita el `// TODO:` de la línea 11 |
| `autenticacion/componentes/autenticacion.textos.ts` | `formulario.errorGenerico: "No pudimos iniciar tu sesión. Inténtalo de nuevo."` |
| `shared/providers/nonce.tsx` (nuevo) | `ProveedorNonce` y `useNonce()` (contexto con el nonce que llega del layout) |

**`sesion.store` como caché visual.** La verdad es `GET /sesion`:
- `RequiereSesion`: `useVerificarSesion(hidratada)` siempre activa (no solo con sesión guardada). Mientras la consulta está pendiente, si hay sesión en caché se pinta la app; si no, `cargando`. Resultado `null` → `limpiar()` y redirección a `/ingresar?volver=…`. Se quita la rama `estaVigente` (líneas 32–34): la web no cierra la sesión por `expiraEn`.
- `escucharNoAutenticado`: además de `limpiar()`, llama una vez a `proveedorSesion.cerrarSesion()` (`DELETE /sesion`, siempre 204) para borrar `__Host-rt`; así `src/proxy.ts` no vuelve a dejar pasar con una cookie muerta.
- La clave `ambrosia:sesion:v1` y su validación Zod no cambian.

### 7.5 Fase 5 · `src/proxy.ts`, CSP con nonce y métricas

`src/proxy.ts` (Next 16 renombró `middleware` a `proxy`):

```ts
import { NextResponse, type NextRequest } from "next/server";
import { politicaContenido } from "@/shared/config/content-security-policy";
import { RUTAS } from "@/shared/config/routes";

const COOKIE_REFRESCO = "__Host-rt";

const RUTAS_PROTEGIDAS = [
  RUTAS.menuDelDia,
  "/plato",
  RUTAS.miPlan,
  RUTAS.asistente,
  RUTAS.controlDiario,
  RUTAS.miPedido,
  RUTAS.direccion,
  RUTAS.pago,
  RUTAS.seguimiento,
  RUTAS.misPedidos,
  RUTAS.perfil,
  RUTAS.ayuda,
];

function esProtegida(ruta: string): boolean {
  return RUTAS_PROTEGIDAS.some((base) => ruta === base || ruta.startsWith(`${base}/`));
}

export function proxy(peticion: NextRequest) {
  const ruta = peticion.nextUrl.pathname;
  const conSesion = peticion.cookies.has(COOKIE_REFRESCO);

  if (esProtegida(ruta) && !conSesion) {
    const destino = new URL(RUTAS.ingresar, peticion.url);
    destino.searchParams.set("volver", `${ruta}${peticion.nextUrl.search}`);
    return NextResponse.redirect(destino);
  }
  if (ruta === RUTAS.inicio) {
    return NextResponse.redirect(new URL(conSesion ? RUTAS.miPlan : RUTAS.ingresar, peticion.url));
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const politica = politicaContenido(nonce);
  const cabeceras = new Headers(peticion.headers);
  cabeceras.set("x-nonce", nonce);
  cabeceras.set("Content-Security-Policy", politica);
  const respuesta = NextResponse.next({ request: { headers: cabeceras } });
  respuesta.headers.set("Content-Security-Policy", politica);
  return respuesta;
}

export const config = {
  matcher: [
    {
      source: "/((?!api/|_next/static|_next/image|images/|favicon.ico|robots.txt).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
```

- `/ingresar` **no** redirige en el proxy aunque haya cookie (una cookie revocada causaría un bucle); lo resuelve `RequiereInvitado` en el cliente.
- El `matcher` excluye `/api/`: así las subidas (hasta 15 MB en reclamaciones) no pasan por el límite de cuerpo del proxy y van directo al `rewrite`.
- `(desarrollo)` (`/sistema-diseno`) sigue con su 404 en producción; en desarrollo se protege con `RequiereSesion` como hoy.
- Las rutas `(legal)` quedan públicas e indexables.
- `src/proxy.ts` usa la cookie solo para la UX; la barrera real es el backend.

`src/shared/config/content-security-policy.ts` (nuevo; `next.config.ts` deja de armar la CSP y se quita su `// TODO:` de la línea 35):

```ts
import { env } from "./env";

const GOOGLE_GSI = "https://accounts.google.com/gsi/";
const GOOGLE = "https://accounts.google.com";

export function politicaContenido(nonce: string, desarrollo = process.env.NODE_ENV !== "production") {
  const imagenes = ["'self'", "data:", "blob:", "https://*.tile.openstreetmap.org"];
  const directivas = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${GOOGLE_GSI}client${desarrollo ? " 'unsafe-eval'" : ""}`,
    `style-src-elem 'self' 'nonce-${nonce}' ${GOOGLE_GSI}style`,
    "style-src-attr 'unsafe-inline'",
    `img-src ${imagenes.join(" ")}`,
    "font-src 'self'",
    `connect-src 'self' ${GOOGLE_GSI}${desarrollo ? " ws:" : ""}`,
    `frame-src ${GOOGLE_GSI}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ];
  return directivas.join("; ");
}
```

- `script-src` sin `'unsafe-inline'`. Next pone el nonce en sus propios scripts al leerlo de la cabecera `Content-Security-Policy` de la petición.
- `style-src-attr 'unsafe-inline'` se mantiene: `next/image`, MUI y Leaflet escriben atributos `style` en el HTML del servidor. Las etiquetas `<style>` de Emotion llevan el nonce.
- `connect-src 'self'` basta para la API y las métricas (R1, R3). `img-src` ya no necesita el origen de las fotos (las sirve `/_next/image`).
- Orígenes de Google: R5 pide `https://accounts.google.com` en `frame-src` y `connect-src`; aquí se acota al prefijo `/gsi/` que documenta Google, y se suma `.../gsi/style` en `style-src-elem` (GIS inyecta su hoja). `GOOGLE` queda exportado para ampliar a todo el origen si alguna versión de GIS lo exige.

`src/app/layout.tsx` pasa a `async` y lee el nonce:

```tsx
export default async function LayoutRaiz({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="es" className={`${fuenteOutfit.variable} ${fuenteNunito.variable}`}>
      <body>
        <ProveedoresApp nonce={nonce}>{children}</ProveedoresApp>
      </body>
    </html>
  );
}
```

`ProveedoresApp({ children, nonce })` usa `<AppRouterCacheProvider options={{ key: "mui", nonce }}>` y `<ProveedorNonce valor={nonce}>`.

**Métricas (R3)**, `beacon-metrics-reporter.ts`:
- `new Blob([JSON.stringify(resultado.data)], { type: "text/plain;charset=UTF-8" })`.
- URL = `env.urlMetricas` = `/api/v1/metricas-web` (mismo origen).
- Se quita el `// TODO:` de la línea 28. `esquemaMetricaVital` ya cumple R3 (`nombre` ≤ 32, `valor` ≥ 0, `id` ≤ 128, `calificacion` opcional, `ruta` ≤ 512).
- Prueba: el `Blob` enviado tiene `type === "text/plain;charset=UTF-8"` y la URL relativa.

### 7.6 Fase 6 · Corte

#### 7.6.1 Pruebas de contrato contra mock y contra http

- Cada puerto tiene `tests/infraestructura/contrato-<puerto>.ts` con `probarContrato<Puerto>(nombre, crear, preparar)`, donde `preparar: () => void | Promise<void>`. Existen hoy 4 (`ProveedorSesion`, `RepositorioEntrega`, `RepositorioPerfil`, `RepositorioPlanCalorico`); se agregan 8: `RepositorioControlDiario`, `ServicioAsistente`, `RepositorioMenu`, `RepositorioPagos`, `RepositorioSeguimiento`, `RepositorioHistorial`, `RepositorioNotificaciones`, `RepositorioReclamaciones`.
- Las expectativas son las de la semilla demo del backend (SPEC 03 §7.2), que equivale al escenario mock `con-pedido`: Carlos con alergias `["Lechuga"]`, no me gusta `["Cebolla"]`, teléfono `987000001`, plan, control de hoy, dirección en `chiclayo`, pedido `AM-1024` de hoy `en_cocina`, 5 pedidos entregados y 2 notificaciones (1 no leída).
- **Toda prueba que cambia datos deja el estado como lo encontró** (por ejemplo, agrega "Maní" y lo quita; cambia el año a 1990 y vuelve a 1973, hombre, `987000001`), porque contra el backend no hay `reiniciarServidorMock`. Lo que necesita un cliente limpio usa una credencial nueva del verificador falso: `demo-contrato-<puerto>-<Date.now()>` (SPEC 05 §7.2).
- Mock: `<puerto>-mock.test.ts` llama a `probarContrato…("mock", …, () => reiniciarServidorMock("con-pedido"))`.
- HTTP: `<puerto>.contrato-http.test.ts` llama a `probarContrato…("http", () => crear…Http(clientePruebas), iniciarSesionDemo)`.

Infraestructura de las pruebas http (`src/shared/tests/http/`):

| Archivo | Contenido |
|---|---|
| `fetch-con-cookies.ts` | `crearFetchConCookies(origen)`: guarda las cookies de `respuesta.headers.getSetCookie()` en un `Map`, las envía en `Cookie`, agrega `Origin: http://localhost:3004` y expone `leerCookie(nombre)` para el CSRF |
| `cliente-pruebas.ts` | `crearClientePruebas()`: `crearClienteHttp({ urlBase: process.env.URL_BACKEND_PRUEBAS, fetch, leerCookie })` |
| `sesion-demo.ts` | `iniciarSesionDemo(cliente, credencial = "demo-carlos")`: `POST /sesion/google` |

`vitest.contrato.config.mts` (nuevo):

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "node",
    include: ["src/**/tests/**/*.contrato-http.test.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
    env: {
      NEXT_PUBLIC_USAR_MOCKS: "false",
      NEXT_PUBLIC_GOOGLE_CLIENT_ID: "0-contrato.apps.googleusercontent.com",
      NEXT_PUBLIC_URL_FOTOS: "http://localhost:4000/api/v1/archivos",
    },
  },
});
```

- `vitest.config.mts` agrega `exclude: ["src/**/*.contrato-http.test.ts"]`.
- Script: `"test:contrato": "vitest run --config vitest.contrato.config.mts"`.
- Requisitos para correrlo (orden):
  1. En `ambrosia-backend`: base vacía, `pnpm db:migrar` y `pnpm db:semilla`.
  2. Backend con `NODE_ENV=test` (activa `VerificadorGoogleFalso`, SPEC 05 §7.2) en `http://localhost:4000` y `CORS_ORIGENES` con `http://localhost:3004`.
  3. En `ambrosia-frontend`: `URL_BACKEND_PRUEBAS=http://localhost:4000/api/v1 pnpm test:contrato`.
- `test:contrato` no entra en `pnpm verificar` (necesita el backend); se corre antes del commit 17 y en cada cambio de contrato.

#### 7.6.2 `NEXT_PUBLIC_USAR_MOCKS=false` (commit 17)

- `.env.example`, `README.md` y `vitest.config.mts` (las pruebas siguen con `"true"` hasta el commit 19).
- Recorrido manual completo contra el backend local (§11.3) antes de seguir.

#### 7.6.3 Migrar pruebas y borrar el mock (commits 18 y 19)

Hoy 35 archivos de prueba fuera de `src/mock-server/` importan `@/mock-server`. Antes de borrarlo:

| Grupo | Archivos | Cómo se migran |
|---|---|---|
| Pruebas del adaptador mock | 13 `tests/infraestructura/*-mock.test.ts` | Se borran con su adaptador. La cobertura queda en `*-http.test.ts` (fetch falso), en los fakes contra el contrato y en `test:contrato` |
| Pantallas de un módulo | 19 `tests/componentes/*.test.tsx` | `vi.mock("../../componentes/hooks/repositorio-<x>", () => ({ repositorio<X>: crearRepositorio<X>Fake(datos) }))` con los fakes de `tests/fakes/`, que se completan con los datos del escenario equivalente (constantes `datos-<modulo>.ts`) |
| Pruebas que cruzan módulos | `navegacion/tests/componentes/estructura-app.test.tsx`, `ayuda/tests/componentes/pantalla-ayuda.test.tsx`, `app/(app)/tests/precarga-inicial.test.tsx` | Mismo `vi.mock` por cada módulo que usan. ESLint suma una excepción solo para `**/tests/**`: pueden importar `@/modulos/*/tests/fakes/*` |

Después (commit 19), se borran:
- `src/mock-server/` completo (con `recorrido-completo.test.ts`; su recorrido pasa a la prueba manual §11.3 y a las e2e del backend).
- Todos los `infraestructura/mocks/` y `shared/infraestructura/simulated-delay.ts` (y su prueba).
- `USAR_MOCKS` (`shared/config/flags.ts`) y las ramas de las fábricas, que pasan a devolver solo el adaptador `http`.
- `NEXT_PUBLIC_USAR_MOCKS`, `NEXT_PUBLIC_RETRASO_MOCK_MS` y `NEXT_PUBLIC_ESCENARIO_MOCK` de `env.ts`, `.env.example` y `vitest.config.mts`. `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_URL_FOTOS` y `URL_BACKEND` pasan a ser obligatorias.
- `BotonGoogle` y `LogoGoogle` si ya no los usa nadie (el estado "Conectando…" se pinta con un esqueleto del tema).
- Las reglas de ESLint `sinMockServer` y la parte `mock-server` de `sinApiNiMockServer`.
- `src/mock-server/**` de la cobertura en `vitest.config.mts`.
- En `README.md`: las secciones de escenarios, `ambrosia:servidor-mock:v1` y reinicio. Se agrega "Cómo levantar el backend local" (enlace a `ambrosia-backend/README.md`) y `pnpm test:contrato`.

#### 7.6.4 Verificar el bundle sin mock

```bash
pnpm build
grep -rlE "servidor-mock|reiniciarServidorMock|Carlos Ramírez|DATOS_PAGO_DEMO" .next/static
pnpm analizar
```

- El `grep` no devuelve ningún archivo.
- En el informe de `pnpm analizar`, ningún módulo de `src/mock-server`. El JavaScript inicial de `/menu-del-dia` baja respecto de la SPEC 20; se anota la cifra en el commit.

#### 7.6.5 Texto propuesto para `CLAUDE.md` (frontend)

Reemplaza el bloque "Estado del proyecto" desde "Las specs implementadas se retiraron…" y la regla 5:

```markdown
SPEC 19 · Integración con el backend **implementada** (<fecha>): contratos alineados con ambrosia-backend (catálogo sin alérgenos ni tintes, `porcionFija`, `fotoUrl`, celular en datos iniciales, métodos de pago `{ id, nombre }`, franja Inmediata, `motivoRechazo` y reenvío de captura); cliente HTTP con CSRF de doble envío, multipart, refresh único ante `TOKEN_VENCIDO` e `Idempotency-Key`; mismo origen con `rewrites` de `/api/v1` a `URL_BACKEND`; un adaptador `http/` por puerto; sesión con Google Identity Services; `src/proxy.ts` con redirecciones por `__Host-rt` y CSP con nonce. `src/mock-server/` se borró.

5. **Datos del backend** detrás de puertos: los adaptadores `http/` usan `obtenerClienteApi()` y el **contrato** de `src/api/`; los mapeadores validan cada respuesta con Zod. Los cálculos (IMC, GER, reparto, almuerzo, porción) son del servidor. Las pruebas de componentes usan los fakes de `tests/fakes/`; `pnpm test:contrato` prueba los adaptadores contra el backend local con la semilla demo.
```

Notas de la base que se borran: las de `vi.resetModules()` con el servidor mock, `ignorarHorarioDemo`, `servidorMock.sesion.iniciarConGoogle` y `servidorMock.perfil.guardarDatosIniciales`. Se agregan:

```markdown
- Pruebas de adaptadores http: `crearClienteHttp({ urlBase: "/api/v1", fetch })` con un `fetch` falso; nunca la red.
- `pnpm test:contrato` exige el backend en `http://localhost:4000` con `NODE_ENV=test` y la semilla demo recién cargada; las pruebas dejan los datos como los encontraron.
- La CSP vive en `src/shared/config/content-security-policy.ts` y la aplica `src/proxy.ts` con un nonce por petición.
```

#### 7.6.6 Texto propuesto para `CEREBRO.md` (frontend)

- §1 Stack: "Fuera de alcance hasta tener su propia spec: backend real, Google Sign-In real…" pasa a "Fuera de alcance: pagos en línea, i18n, modo oscuro, Playwright, Storybook, PWA, analítica." y "Scripts de terceros: Google Identity Services (`accounts.google.com/gsi/client`) con `next/script` `lazyOnload` y nonce."
- §2 "Cambio mock → backend": se cambia por "Adaptadores": `infraestructura/http/<puerto>-http.ts` + el mismo mapeador; la fábrica devuelve el adaptador http.
- §2.1 se reemplaza por "Contrato de API": `src/api/` sigue siendo la especificación; el servidor mock ya no existe; los DTO cambian primero en el backend y después aquí, en el mismo PR que su prueba de contrato.
- §7: "Sesión del usuario" → "caché visual; la verdad es `GET /sesion`"; "Pedido en curso" → `sessionStorage` `ambrosia:pedido:v3`, sin nota de cocina, se vacía al cerrar sesión.
- §8 "Fase backend": cookies `__Host-at`/`__Host-rt` HttpOnly + `csrf_token` y `X-CSRF-Token`; mismo origen con `rewrites`; `src/proxy.ts`; CSP con nonce sin `'unsafe-inline'` en `script-src`; `connect-src 'self'`; `Cross-Origin-Opener-Policy: same-origin-allow-popups` por GIS.
- §9: se quita "Servidor mock"; se agrega "Adaptadores http con `fetch` falso" y "`pnpm test:contrato`".
- §11: fila "19 · Integración con el backend ✅" (renombra la antigua "16 · Backend real").
- §12: #5 "Datos de pago: `GET /pagos/datos`, métodos dinámicos del admin"; #7 "fotos subidas en el admin (`fotoUrl`)"; #10 "horario `horaInicio`–`horaLimite` del admin; franja Inmediata si está activa; ya no hay `ignorarHorarioDemo` en la web"; #14 "porción fija del admin para la ensalada (150 o 300 g) y bebida de `porcion_bebida_ml` (250 ml)"; nueva #16 "Alergias: viajan al pedido como texto para cocina; ningún plato se bloquea"; nueva #17 "Celular obligatorio en Completa tu perfil"; nueva #18 "Pago rechazado: el cliente vuelve a subir la captura desde Seguimiento".

## 8 · Rendimiento

| # guía | Punto | Cómo | Comprobación |
|---|---|---|---|
| 01 | Menos viajes | Mismo origen: sin preflight CORS (el `fetch` es same-origin) | DevTools → Network: ningún `OPTIONS` |
| 02 | Imágenes modernas | Fotos por `next/image` (AVIF/WebP) desde `/_next/image` | La respuesta de una foto es `image/avif` o `image/webp` |
| 06 | Estáticos desde CDN | `assetPrefix` con `URL_CDN` (sin cambios) | `/_next/static` desde el CDN en producción |
| 13 | Sondeo acotado | Seguimiento cada 15 s solo con pedido en curso o pago rechazado; campana cada 30 s | Sin peticiones de seguimiento con el pedido entregado |
| 14 | Reintentos seguros | `GET` 1 reintento; `POST` solo con `Idempotency-Key` | Prueba §7.1 #8 |
| 22 | Bundle sin código muerto | Se borra `src/mock-server/` (motor del chat, cálculos, semillas) | §7.6.4 |
| 30 | Métricas reales | `sendBeacon` same-origin a `/api/v1/metricas-web` | Filas en `metricas_web` con `app = cliente` |

Costo aceptado: leer `headers()` en el layout raíz hace dinámicas todas las rutas (incluidas las legales). Se mide LCP de `/terminos` antes y después; si sube más de 200 ms, `(legal)` pasa a un layout raíz propio sin nonce (sus páginas no cargan scripts de terceros).

## 9 · Seguridad

- **Cookies**: `__Host-at`, `__Host-rt` (HttpOnly) y `csrf_token` (legible) son del origen de la web gracias al `rewrite` (R1). La web nunca guarda tokens en `localStorage`; `ambrosia:sesion:v1` solo guarda nombre, correo e id para pintar.
- **CSRF**: doble envío en toda mutación salvo `/auth/refresh`, `/metricas-web` y `/reclamaciones` (`@SinCsrf`, solo `Origin`).
- **CSP**: nonce por petición, `script-src` sin `'unsafe-inline'`, `'strict-dynamic'`, `connect-src 'self'` + GIS, `frame-ancestors 'none'`.
- **Zod** en cada respuesta (mapeadores), en cada cuerpo antes de enviarlo y en la credencial de Google.
- **Archivos**: tipo por firma (bytes mágicos) y ≤ 5 MB antes de subir (`validarImagen`); el servidor vuelve a validar.
- **Borrador del pedido**: en `sessionStorage`, sin nota de cocina, y se vacía al cerrar sesión (§4.4.1).
- **PII**: el celular solo se envía a `PUT /me/perfil/datos-iniciales`; no se registra en métricas ni en consola. Las métricas no llevan datos del usuario (solo `ruta` normalizada en el servidor).
- **Proxy**: solo UX; ninguna decisión de seguridad depende de la cookie vista por `src/proxy.ts`.
- **Sin secretos en `NEXT_PUBLIC_*`**: `NEXT_PUBLIC_GOOGLE_CLIENT_ID` es público por diseño; `URL_BACKEND` es solo de servidor.
- **`dangerouslyAllowLocalIP`** solo en desarrollo.

## 10 · Uso en las webs: los `// TODO:` que se resuelven

`grep -rn "TODO" src next.config.ts` devuelve 48 líneas, pero solo **33 son `// TODO:`**. Las otras 15 son coincidencias de texto: 9 con `METODOS_PAGO` o `NOMBRES_METODO` (`src/api/index.ts:212`, `src/api/pago.contrato.ts:3,5,40`, `src/modulos/pago/componentes/pago.textos.ts:4,75`, `src/modulos/pago/dominio/metodo-pago.ts:3,5,33,55,59`; desaparecen con §3.6 y §4.3) y 4 con la constante `TODOS` en `perfil/tests/aplicacion/completar-perfil.test.ts:7,20,36,48`. El encargo hablaba de 47; la cifra real hoy es 33.

| # | Archivo:línea | Texto (resumido) | Cómo se resuelve | Fase | Spec backend |
|---|---|---|---|---|---|
| 1 | `src/api/endpoints.ts:3` | confirmar con el equipo de backend cada ruta | Rutas confirmadas; se agregan `auth.refrescar`, `pedidos.reenviarComprobante`, `metricas.registrar` y `PREFIJO_API` | 1 | 02, 04, 05, 07, 09–13, 17 |
| 2 | `src/mock-server/asistente/motor-flujos.ts:57` | el servicio del chat envía este JSON a `POST /me/medidas` | El backend llama a `ComandosNutricion` dentro de su transacción; se borra con el mock | 6 | 10, 11 |
| 3 | `src/mock-server/calculos/feriados-peru.ts:1` | el backend mantendrá la lista oficial de feriados | Tabla `feriados` + `PUT /admin/configuracion/feriados`; se borra con el mock | 6 | 07, 17 |
| 4 | `src/mock-server/db.ts:173` | quitar cuando existan las APIs del chat y del control diario | Conversaciones y controles en la base; se borra con el mock | 6 | 10, 11 |
| 5 | `src/mock-server/db.ts:178` | quitar junto con `sinDatosTemporales` | Igual que el 4 | 6 | 10, 11 |
| 6 | `src/mock-server/handlers/medidas.ts:16` | reemplazar por `POST`/`GET /me/medidas` | Lo usa el backend desde el chat; se borra con el mock | 6 | 10 |
| 7 | `src/mock-server/handlers/pagos.ts:7` | cuentas reales en `GET /pagos/datos` | `repositorio-pagos-http.ts`; se borra con el mock | 4 / 6 | 07 |
| 8 | `src/mock-server/handlers/pedidos.ts:168` | el backend guardará la imagen del comprobante | `POST /pedidos` multipart; se borra con el mock | 4 / 6 | 13 |
| 9 | `src/mock-server/handlers/reclamaciones.ts:34` | imágenes adjuntas y copia por correo | `POST /reclamaciones` multipart; correo del backend; se borra con el mock | 4 / 6 | 17 |
| 10 | `src/mock-server/handlers/sesion.ts:27` | verificar el ID token de Google y emitir cookie HttpOnly | `POST /sesion/google`; se borra con el mock | 5 / 6 | 05 |
| 11 | `src/mock-server/index.ts:18` | borrar `src/mock-server/` cuando los adaptadores http hablen con el backend | Commit 19 | 6 | — |
| 12 | `src/modulos/asistente-chat/infraestructura/fabrica-servicio-asistente.ts:5` | devolver `crearServicioAsistenteHttp()` si `USAR_MOCKS` es false | `http/servicio-asistente-http.ts`; fábrica `USAR_MOCKS ? mock : http` | 4 | 11 |
| 13 | `src/modulos/asistente-chat/infraestructura/mocks/servicio-asistente-mock.ts:16` | simulación temporal del API del chat | Se borra con los mocks | 6 | 11 |
| 14 | `src/modulos/autenticacion/infraestructura/fabrica-proveedor-sesion.ts:6` | devolver `crearProveedorSesionHttp()` | `http/proveedor-sesion-http.ts` | 4 | 05 |
| 15 | `src/modulos/autenticacion/infraestructura/mocks/proveedor-sesion-mock.ts:11` | la credencial será el ID token de GIS | `iniciarConGoogle(credencial)`; GIS en el botón | 5 | 05 |
| 16 | `src/modulos/control-diario/infraestructura/fabrica-repositorio-control-diario.ts:5` | devolver `crearRepositorioControlDiarioHttp()` (404 → null) | `http/repositorio-control-diario-http.ts` | 4 | 10 |
| 17 | `src/modulos/control-diario/infraestructura/mocks/repositorio-control-diario-mock.ts:9` | simulación temporal del control diario | Se borra con los mocks | 6 | 10 |
| 18 | `src/modulos/historial-pedidos/infraestructura/fabrica-repositorio-historial.ts:6` | `GET /me/pedidos?mes=` | `http/repositorio-historial-http.ts` | 4 | 13 |
| 19 | `src/modulos/legal/infraestructura/fabrica-repositorio-reclamaciones.ts:6` | `POST /reclamaciones` multipart y `GET /config/proveedor` | `http/repositorio-reclamaciones-http.ts` | 4 | 17, 07 |
| 20 | `src/modulos/menu/infraestructura/fabrica-repositorio-menu.ts:6` | `GET /menu/del-dia`, `GET /menu/platos/{id}`, `POST …/porcion` | `http/repositorio-menu-http.ts` | 4 | 12 |
| 21 | `src/modulos/notificaciones/infraestructura/fabrica-repositorio-notificaciones.ts:6` | `GET /me/notificaciones`, `POST …/leida` | `http/repositorio-notificaciones-http.ts` | 4 | 13 |
| 22 | `src/modulos/pago/infraestructura/fabrica-repositorio-pagos.ts:6` | `GET /pagos/datos` y `POST /pedidos` multipart | `http/repositorio-pagos-http.ts` | 4 | 07, 13 |
| 23 | `src/modulos/pedido/infraestructura/fabrica-repositorio-entrega.ts:6` | `GET /config/entrega`, dirección y `/geo/direccion` | `http/repositorio-entrega-http.ts` | 4 | 07, 09 |
| 24 | `src/modulos/perfil/infraestructura/fabrica-repositorio-perfil.ts:6` | `GET/POST/DELETE /me/perfil…` | `http/repositorio-perfil-http.ts` | 4 | 09 |
| 25 | `src/modulos/perfil/infraestructura/mocks/repositorio-perfil-mock.ts:60` | en el http usar `PUT /me/perfil/datos-iniciales` | Lo hace el adaptador http; el TODO se quita en la Fase 4 y el archivo se borra en la 6 | 4 | 09 |
| 26 | `src/modulos/perfil/infraestructura/mocks/repositorio-perfil-mock.ts:67` | en el http usar `POST /me/perfil/consentimientos` | Igual que el 25 | 4 | 09 |
| 27 | `src/modulos/plan-calorico/infraestructura/fabrica-repositorio-plan-calorico.ts:6` | `GET /me/plan-calorico` (404 → null) | `http/repositorio-plan-calorico-http.ts` | 4 | 10 |
| 28 | `src/modulos/seguimiento/componentes/hooks/use-pedido-activo.ts:13` | evaluar push o SSE en lugar del sondeo de 15 s | Se mantiene el sondeo (SPEC 13 §7.7) y se quita el TODO | 2 | 13 |
| 29 | `src/modulos/seguimiento/infraestructura/fabrica-repositorio-seguimiento.ts:6` | `GET /me/pedidos/activo` (404 → null) | `http/repositorio-seguimiento-http.ts` (con `reenviarComprobante`) | 4 | 13 |
| 30 | `src/shared/config/flags.ts:1` | poner `NEXT_PUBLIC_USAR_MOCKS=false` | Commit 17; el archivo se borra en el 19 | 6 | — |
| 31 | `src/shared/infraestructura/http/http-client.ts:77` | credenciales en cookie y cabecera anti-CSRF | §7.1 | 3 | 04, 05 |
| 32 | `src/shared/infraestructura/metrics/beacon-metrics-reporter.ts:28` | endpoint real de métricas | `/api/v1/metricas-web`, `text/plain` | 5 | 02, 18 (R3) |
| 33 | `next.config.ts:35` | CSP con nonce por petición y `proxy.ts` | `src/proxy.ts` + `content-security-policy.ts` | 5 | — |

## 11 · Pruebas

Todas con `pnpm vitest run --maxWorkers=2` (memoria del proyecto). `pnpm test:contrato` corre en serie.

### 11.1 Unitarias

| Capa | Casos |
|---|---|
| `src/api/tests` | §3.2 (estados nuevos); `esquemaItemMenuDto`: con `precioPor100Centimos: 690, porcionFija: null` válido, con `null` y `{ 150, "g", 300 }` válido, con ambos o ninguno inválido, con `tinte` se ignora (Zod quita claves desconocidas) y el resultado no tiene `tinte`; `esquemaConfigEntregaDto`: 21 zonas inválido, franja `inmediata` inválida, `horaInicio "11:00"` y límite `"08:00"` inválido, `inmediata { 45, 35 }` inválido; `esquemaCrearPedidoDto`: `notaCocina "<b>"` inválido, `metodoPago "yape"` y `"cuenta:bcp"` válidos; `esquemaPedidoDto` con `metodoPago { id: "yape", nombre: "Yape" }` y `motivoRechazo` de 201 caracteres inválido; `esquemaDatosPagoDto` con ids repetidos inválido y con 11 métodos inválido; celular de §3.5 |
| Dominio | §5.1–§5.6 (menú sin alergias, celular, métodos, franjas y `motivoCierre`, `puedeReenviarComprobante`, `pagosNuevos`) |
| Aplicación (fakes) | `confirmarPedido` sin archivo → `PagoIncompleto(["comprobante"])`; `reenviarComprobante` (3 casos de §5.5); `iniciarSesionConGoogle` con credencial vacía no llama al puerto; `completarPerfil` con celular inválido no llama al puerto |
| Cliente HTTP | Los 12 puntos de §7.1, más `rellenarRuta` (`{ id: "a/b" }` → `a%2Fb`; clave faltante → error) |
| `con-errores-de-dominio` | 401 `CREDENCIALES_INVALIDAS` → `ErrorAplicacion` (no dispara `avisarNoAutenticado`); 401 `NO_AUTENTICADO` → `ErrorNoAutenticado` |
| Adaptadores http | §7.3 (una prueba por método de cada puerto) |
| `env.ts` | §7.2 |
| `content-security-policy.ts` | Sin `'unsafe-inline'` en `script-src`; el nonce aparece en `script-src` y `style-src-elem`; `connect-src` contiene `'self'` y `https://accounts.google.com/gsi/`; `ws:` solo en desarrollo |
| `src/proxy.ts` | `/mi-plan` sin cookie → 307 a `/ingresar?volver=%2Fmi-plan`; con cookie → pasa con `Content-Security-Policy` y `x-nonce`; `/` con cookie → `/mi-plan`, sin cookie → `/ingresar`; `/ingresar` con cookie → pasa; `/terminos` sin cookie → pasa; dos peticiones → nonces distintos |
| Métricas | `Blob` `text/plain;charset=UTF-8` a `/api/v1/metricas-web` |

### 11.2 Componentes

Los de §5 y, en `autenticacion`: con `USAR_MOCKS=false` la pantalla de ingreso pinta el contenedor del botón de GIS (el script se simula con `window.google` falso que llama a `callback({ credential: "demo-carlos" })`) y la mutación recibe esa credencial; un 401 `CREDENCIALES_INVALIDAS` "Tu correo de Google no está verificado." se muestra textual; `RequiereSesion` con sesión en caché y `GET /sesion` → `null` limpia, llama a `cerrarSesion` y redirige.

### 11.3 Recorrido manual contra el backend local (antes del commit 17 y después del 19)

Backend con la semilla demo (`NODE_ENV=development`, cliente de Google real de desarrollo) y la web en `http://localhost:3004`:

1. `/mi-plan` sin sesión → `/ingresar?volver=%2Fmi-plan` sin parpadeo (lo hace el proxy).
2. Ingresar con Google; DevTools → Application: `__Host-at`, `__Host-rt` (HttpOnly) y `csrf_token` en `localhost:3004`. Ninguna petición `OPTIONS`.
3. Con un cliente nuevo: "Completa tu perfil" exige celular; `PUT /me/perfil/datos-iniciales` lleva `X-CSRF-Token`.
4. Asistente `PLAN_CALORICO` y Control diario; recargar a mitad del chat no pierde el plan guardado.
5. `/menu-del-dia`: un plato con "Lechuga" en el nombre se puede pedir; la ensalada mediana muestra 150 g y S/ 3.00; la bebida 250 ml.
6. Mi pedido con "Inmediata (35–45 min)" si el admin la activó; pago con un método creado en el admin; `POST /pedidos` multipart con `Idempotency-Key`.
7. En el admin, rechazar el pago con motivo: la campana del cliente muestra "No pudimos confirmar tu pago" (≤ 30 s) y `/seguimiento` la tarjeta con el motivo; reenviar la captura deja el pago "Por confirmar".
8. Borrar `__Host-at` a mano y navegar: una sola llamada a `/auth/refresh` y la pantalla sigue.
9. Revocar la sesión desde el backend: siguiente petición → `/ingresar`, sin bucle.
10. Libro de Reclamaciones con 2 imágenes → constancia `RC-2026-…`.
11. Consola sin violaciones de CSP; `/_next/image` sirve las fotos.

### 11.4 Contrato (`pnpm test:contrato`)

Cada `contrato-<puerto>.ts` verde con `mock` (en `pnpm test`, hasta el commit 19), con `fake` (siempre) y con `http` (contra el backend). Casos mínimos por puerto:

| Puerto | Casos |
|---|---|
| `ProveedorSesion` | sin sesión → `null`; `iniciarConGoogle("demo-carlos")` → sesión válida que luego se obtiene; cerrar → `null` |
| `RepositorioPerfil` | Carlos con `["Lechuga"]`/`["Cebolla"]` y teléfono `987000001`; agregar y quitar "Maní" (vuelve al estado inicial); duplicado → `ErrorIngrediente("duplicado")`; datos iniciales cambiados y restaurados |
| `RepositorioPlanCalorico` | Carlos con plan; cliente nuevo → `null` |
| `RepositorioControlDiario` | Carlos con el control de hoy; cliente nuevo → `null` |
| `ServicioAsistente` | iniciar `PLAN_CALORICO` con un cliente nuevo con datos iniciales → respuesta válida; cerrar |
| `RepositorioMenu` | menú de hoy con 3 platos; plato del seco con `carbohidratoBase` = arroz; porción seco + arroz + chicha + ensalada mediana = 4180 céntimos (SPEC 12 §11.2, Carlos de la semilla) |
| `RepositorioEntrega` | config con franjas, zona `chiclayo` activa y local con dirección; dirección de Carlos; `buscarDireccionDePunto` dentro de Chiclayo → `zonaId: "chiclayo"` |
| `RepositorioPagos` | `yape`, `plin` y `transferencia`; confirmar un pedido de Carlos → `PedidoYaExiste` (ya tiene `AM-1024`) |
| `RepositorioSeguimiento` | Carlos → `AM-1024` `en_cocina` con `pago.estado` `por_confirmar` o `confirmado`; cliente nuevo → `null`; reenviar con pago no rechazado → `PagoNoRequiereCaptura` |
| `RepositorioHistorial` | mes actual con `AM-1024` + los entregados del mes |
| `RepositorioNotificaciones` | 2 notificaciones, 1 no leída; marcar la no leída y volver a listar (el estado queda cambiado: se acepta, la prueba es idempotente) |
| `RepositorioReclamaciones` | proveedor de la semilla; registrar una hoja sin adjuntos → código `RC-AAAA-NNNNNN` (crea una fila nueva en cada corrida; el throttle es 5 por hora por IP, por eso hay una sola prueba de registro) |

## 12 · Criterios de aceptación

1. `src/api/` coincide campo por campo con los DTO de las specs 05, 07, 09, 12, 13 y 17 con las correcciones R6–R9 y R12; ningún contrato del cliente tiene `tinte`, `alergenos`, `ingredientes` ni `ignorarHorarioDemo`.
2. Con `NEXT_PUBLIC_USAR_MOCKS=true` y antes del commit 19, `pnpm verificar` pasa con el servidor mock alineado.
3. Ningún plato se marca como no disponible por las alergias; el detalle no muestra ingredientes; la foto real se ve por `next/image`.
4. "Completa tu perfil" no avanza sin un celular `^9\d{8}$`, y `/perfil` lo muestra y edita.
5. `/pago` muestra los métodos que devuelve `GET /pagos/datos`, sean 1 o 10, y el nombre del método llega del servidor.
6. La franja Inmediata aparece solo si `inmediata !== null` y se envía como `franjaId: "inmediata"`.
7. Un pago rechazado muestra su motivo en `/seguimiento` y permite reenviar la captura; las notificaciones de pago llevan a `/seguimiento`.
8. Toda mutación lleva `X-CSRF-Token`; los envíos con archivo son `multipart/form-data` sin `Content-Type` manual; un `TOKEN_VENCIDO` produce un solo `POST /auth/refresh` aunque haya peticiones concurrentes.
9. El navegador solo habla con su propio origen para la API (`/api/v1`) y las métricas.
10. Cada puerto tiene adaptador `http/` con el mismo mapeador que el mock, y su prueba de contrato pasa contra el backend local (`pnpm test:contrato`).
11. Ingreso con Google real; `src/proxy.ts` redirige sin cookie; la CSP lleva nonce y `script-src` no tiene `'unsafe-inline'`; la consola no muestra violaciones en el recorrido de §11.3.
12. `src/mock-server/` no existe, el bundle no contiene sus cadenas (§7.6.4) y `grep -rn "TODO:" src next.config.ts` no devuelve nada.
13. `CLAUDE.md` y `CEREBRO.md` describen el estado nuevo (§7.6.5 y §7.6.6).
14. `pnpm verificar` (con `--maxWorkers=2`) en verde y cobertura ≥ 90 % en `dominio`, `aplicacion`, `shared/utils` y `api`.

## 13 · Supuestos y pendientes

### 13.1 Decisiones propias de esta spec

| # | Decisión | Motivo |
|---|---|---|
| D1 | El binario viaja aparte del DTO (`confirmarPedido(solicitud, archivo)`, `reenviarComprobante(id, c, archivo)`, `AdjuntoConArchivo`) con el tipo `ArchivoLocal` del dominio | El dominio sigue sin conocer `Blob`/`File`; el adaptador http comprueba `instanceof Blob` |
| D2 | Los errores propios del módulo (ingrediente, pago, reenvío) se traducen en `mappers/mapeador-error-*.ts` compartidos por mock y http | Hoy viven dentro del adaptador mock y el http los necesita iguales |
| D3 | `401` con código distinto de `NO_AUTENTICADO` deja de cerrar la sesión | `CREDENCIALES_INVALIDAS` en el ingreso no debe disparar `avisarNoAutenticado` |
| D4 | `/ingresar` no redirige en el proxy | Evita el bucle con una cookie `__Host-rt` revocada |
| D5 | Al recibir `NO_AUTENTICADO`, la web llama a `DELETE /sesion` | Borra `__Host-rt` para que el proxy no deje pasar con una cookie muerta |
| D6 | `style-src-attr 'unsafe-inline'` se mantiene y `style-src-elem` lleva el nonce | `next/image`, MUI y Leaflet escriben atributos `style` en el HTML del servidor |
| D7 | Orígenes de GIS acotados a `https://accounts.google.com/gsi/`, más `…/gsi/style` | Es lo que documenta Google; R5 pide todo el origen, que se puede ampliar sin romper nada |
| D8 | `Cross-Origin-Opener-Policy: same-origin-allow-popups` | Con `same-origin` la ventana emergente de GIS no devuelve la credencial |
| D9 | `TIEMPO_LIMITE_SUBIDA_MS = 60_000` para multipart | 5 MB por 3G pueden tardar más de 15 s |
| D10 | `NEXT_PUBLIC_URL_FOTOS` = `ARCHIVOS_URL_PUBLICA` del backend y fotos siempre por `/_next/image` | El navegador queda en su origen (`img-src 'self'`); `dangerouslyAllowLocalIP` solo en desarrollo |
| D11 | Claves nuevas `ambrosia:servidor-mock:v2` (`localStorage`) y `ambrosia:pedido:v3` (`sessionStorage`, sin `notaCocina`) | Lo guardado con el contrato viejo se descarta; el borrador del pedido no deja datos de salud en el equipo (§4.4.1) |
| D12 | Pruebas de componentes con `vi.mock` del singleton `componentes/hooks/repositorio-<x>.ts` y los fakes existentes; excepción de ESLint solo en `tests/` para fakes de otros módulos | Es el punto de inyección que ya existe; no hace falta un servidor falso nuevo |
| D13 | Pruebas de contrato http que restauran el estado y clientes `demo-contrato-*` | El backend no tiene un "reiniciar" por prueba |
| D14 | Aviso "Abrimos los pedidos de hoy a las …" solo en Mi pedido | `MenuDelDiaDto` no trae `horaInicioPedidos` |
| D15 | Puerto de desarrollo 3004 (sin cambios) | R2 corregida: la web cliente sigue en `http://localhost:3004` |

### 13.2 Inconsistencias encontradas (para el coordinador o el dueño)

| # | Dónde | Qué | Propuesta |
|---|---|---|---|
| I1 | Encargo | Dice 47 `// TODO:`; hay 33 (48 líneas con "TODO", 15 son coincidencias) | Se usa la cifra real (§10) |
| I2 | SPEC 13 §6.1 y §10.2 | `metodoPago` con `^[a-z0-9-]{1,40}$` (sin `:`) | Manda R6: `^[a-z0-9:-]{1,40}$` |
| I3 | SPEC 13 §7.1 (`estadoPedidos`) vs SPEC 07 §4.2 y SPEC 12 §6.2 | La 13 abre "si hora < fin"; la 07 y la 12 usan `[horaInicio, horaFin)` | Alinear la 13 con la 07: un pedido a las 06:00 se rechazaría distinto en `/config/entrega` y en `POST /pedidos` |
| I4 | SPEC 05 §6.2 | Google caído → 503 `INTERNO` | Manda R16: 503 `SERVICIO_NO_DISPONIBLE` |
| I5 | SPEC 02 §6.10 | Métricas con `id` ≤ 64 y `ruta` ≤ 200 | Manda R3 (128 y 512); la SPEC 18 §5.9 ya lo ajusta |
| I6 | SPEC 13 §13 | `LocalRecojoDto.direccion` 120 | Manda R7: 160 en las dos webs |
| I7 | R17 (tiempo límite de 9 s en el servidor) | Una subida de 5 MB (15 MB en reclamaciones) en una red lenta pasa de 9 s antes de que el controlador lea el cuerpo | El backend debe excluir las rutas multipart del interceptor de tiempo o contar desde el fin del cuerpo |
| I8 | SPEC 02 / 18 (throttle por IP) | Con `rewrites`, todas las peticiones llegan desde la IP del servidor Next; `/auth/refresh` (5/min por IP) y `/sesion/google` se agotarían para todos | El backend debe confiar en `X-Forwarded-For` solo desde la red del servidor web (`trustProxy` con la lista de esas IP) y el despliegue (P3) debe fijarlo |
| I9 | SPEC 13 §4.3 | El mensaje de `pago.rechazado` dice "vuelve a subir la captura desde Mi pedido"; la pantalla de reenvío es Seguimiento | Cambiar el texto del backend a "desde Seguimiento" o aceptar que el enlace de la notificación lleva a `/seguimiento` |
| I10 | SPEC 13 franja inmediata | Pedido a las 23:59 → `inicio = fin = "23:59"` y `esquemaFranjaDto` exige `inicio < fin` | Que el backend rechace la inmediata si `fin` quedaría igual a `inicio` (en la práctica, horario de pedidos cerrado) |
| I11 | SPEC 12 §6.1 vs §6.4 | `porcionFija.cantidad` hasta 5000 y `PorcionDto.componentes.cantidad` hasta 2000 | Limitar la porción fija a 2000 en el admin (SPEC 08) o subir el máximo del componente |
| I12 | Textos legales y de Ayuda | `terminos.ts:133`, `privacidad.ts:90`, `ayuda.textos.ts:25` y `legal/*.md` prometen que no se puede pedir un plato con alérgenos | Texto nuevo de §5.1; **revisión del abogado** |
| I13 | CEREBRO web §12 #14 | Bebida "300 ml fija" | Ahora 250 ml de `porcion_bebida_ml` (SPEC 12) |
| I14 | `next.config.ts` `allowedDevOrigins: ["192.168.101.12"]` | Por LAN y `http`, el navegador no guarda cookies `Secure`/`__Host-`: la sesión real no funciona en el celular de pruebas | Probar en LAN con `next dev --experimental-https` o un túnel https |
| I15 | Semilla demo (SPEC 03 §7.2) | No dice si `inmediata_activa` está encendida | Encenderla en la semilla demo para poder probar la franja Inmediata (§11.3 paso 6) |
| I16 | SPEC 04 §6 | El backend también envía `X-CSRF-Token` en las respuestas de sesión pensando en otro host | Con mismo origen no hace falta, pero el cliente lo usa como respaldo si la cookie no se puede leer |

### 13.3 Pendientes

- Supresión de cuenta (ARCO): el backend ofrece `DELETE /me` (SPEC 09 §5.1). La pantalla "Eliminar mi cuenta" de `ambrosia-frontend`, con la confirmación "ELIMINAR MI CUENTA", queda para una spec propia de la web.

- P1 (servidor de imágenes en producción): `NEXT_PUBLIC_URL_FOTOS` cambia al dominio del servidor de imágenes; `remotePatterns` lo toma solo.
- P3 (despliegue): `URL_BACKEND` interno, `trustProxy` (I8), HTTPS en todos los entornos y `CORS_ORIGENES` con el dominio público de la web.
- Precios reales del catálogo (P4): cambian los números de §11.4 (`RepositorioMenu`).
- Si GIS deja de aceptar `ux_mode: "popup"` con FedCM, se revisa D8 y la `Permissions-Policy` (`identity-credentials-get`).
