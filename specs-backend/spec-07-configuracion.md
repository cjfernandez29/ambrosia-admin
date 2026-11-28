# SPEC 07 · Configuración del negocio

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01, 02, 03, 04, 05, 06 · Cerebro: §3.3 (módulo `configuracion`), §4, §5, §6, §8 (#03, #10, #28)

## 1 · Objetivo

Construir el módulo `configuracion`, la fuente única de los datos que el negocio cambia sin programar:

- Horario de pedidos (inicio, fin = hora límite), entrega inmediata y porción de bebida.
- Franjas de entrega, zonas de reparto con su caja lat/lng, puntos de recojo con coordenadas y métodos de pago con sus datos.
- Datos del proveedor (Libro de Reclamaciones) y feriados por año.

El administrador los edita en `/admin/configuracion/*`. La web del cliente los lee ya transformados en `GET /config/entrega`, `GET /pagos/datos` y `GET /config/proveedor`. Los demás módulos (pedidos, catálogo, clientes, reclamaciones) los leen por el puerto público `ConsultaConfiguracion`, siempre desde una caché en memoria que se invalida por evento.

## 2 · Alcance

**Entra**
- `GET /admin/configuracion` y los `PUT` de los bloques `pedidos`, `franjas`, `zonas`, `puntos-recojo`, `metodos-pago` y `proveedor`.
- `GET` y `PUT /admin/configuracion/feriados?anio=`.
- `GET /config/entrega`, `GET /pagos/datos` y `GET /config/proveedor`.
- Puerto público `application/public/consulta-configuracion.ts`.
- Caché `config:`, `proveedor` y `feriados:<anio>` con invalidación por el evento `configuracion.cambiada`.
- Auditoría de cada cambio.

**No entra**
- Cambiar `version_consentimiento` desde la API (se cambia con una migración de datos cuando cambian los textos legales; ver §13).
- Revalidar franja, zona y método al crear un pedido: SPEC 13 (usa el puerto de esta spec).
- Guardar la dirección del cliente y la geocodificación: SPEC 09 (usa `zonaActivaQueContiene`).
- Pantallas nuevas del admin (proveedor, feriados, campos nuevos de zona, punto y método): SPEC 20.

## 3 · Modelo de datos

Tablas de la SPEC 03, sin cambios de esquema:

| Tabla | Uso |
|---|---|
| `configuracion` (fila única `id = 1`) | `hora_inicio_pedidos`, `hora_fin_pedidos`, `entrega_inmediata`, `inmediata_activa`, `telefono_atencion`, `porcion_bebida_ml`, `ignorar_horario`, `razon_social`, `ruc`, `domicilio_fiscal`, `correo_atencion`, `version_consentimiento`, `version`, `actualizado_por_id` |
| `franjas` | `id`, `inicio`, `fin`, `activa`. Único `(inicio, fin)`. Se leen ordenadas por `inicio` |
| `zonas_reparto` | `id`, `nombre`, `nombre_clave` (único), `distrito`, `provincia`, `costo_centimos`, `activa`, `lat_min`, `lat_max`, `lng_min`, `lng_max`, `orden` |
| `puntos_recojo` | `id`, `nombre`, `nombre_clave` (único), `direccion`, `lat`, `lng`, `estado`, `orden` |
| `metodos_pago` | `id`, `nombre`, `nombre_clave` (único), `nota`, `activo`, `tipo`, `numero`, `titular`, `banco`, `cuenta`, `cci`, `razon_social`, `orden` |
| `feriados` | `fecha` (PK), `nombre` |
| `direcciones_entrega` | No se lee (es de `clientes`). Su llave foránea `zona_id` con `ON DELETE RESTRICT` impide borrar una zona con direcciones |
| `auditoria`, `eventos_outbox` | Auditoría y evento `configuracion.cambiada` |

Mapeo del enum `EntregaInmediata` ↔ API: `min_25_35` ↔ `"25-35"`, `min_35_45` ↔ `"35-45"`, `min_45_60` ↔ `"45-60"`.

No hay índices nuevos: son tablas de menos de 50 filas que se leen enteras y se cachean (cerebro §8 #17: nada "por si acaso").

## 4 · Dominio (`src/modules/configuracion/domain`)

### 4.1 Objetos de valor y entidades

| Archivo | Contenido |
|---|---|
| `value-objects/id-configuracion.vo.ts` | `^[a-z0-9:-]{1,40}$`. Reservado: `inmediata` (no se acepta como id de franja) |
| `value-objects/rango-entrega-inmediata.vo.ts` | `"25-35" \| "35-45" \| "45-60"` con `minimoMin` y `maximoMin` |
| `value-objects/caja-geografica.vo.ts` | `latMin < latMax`, `lngMin < lngMax`, lat en [-90, 90], lng en [-180, 180]. `contiene(lat, lng)` con bordes incluidos (`>=` y `<=`) |
| `value-objects/telefono-atencion.vo.ts` | `^[0-9 ]{6,20}$` |
| `value-objects/ruc.vo.ts` | `^\d{11}$` |
| `entities/horario-pedidos.ts` | `horaInicio`, `horaFin` (`Hora` de shared), `entregaInmediata`, `inmediataActiva`, `porcionBebidaMl`. Regla: `horaFin` posterior a `horaInicio`. Método `estanAbiertos(horaLima: Hora, ignorarHorario: boolean)` = `ignorarHorario \|\| (horaInicio ≤ horaLima < horaFin)` |
| `entities/franja.ts` | `id`, `inicio`, `fin`, `activa`; `fin > inicio` |
| `entities/zona-reparto.ts` | `id`, `nombre`, `nombreClave`, `distrito`, `provincia`, `costoCentimos` (0–5000), `activa`, `caja`, `orden` |
| `entities/punto-recojo.ts` | `id`, `nombre`, `nombreClave`, `direccion`, `lat`, `lng`, `estado`, `orden`. Si `estado = activo`, `lat` y `lng` son obligatorias. Las dos vienen juntas o ninguna |
| `entities/metodo-pago.ts` | `id`, `nombre`, `nombreClave`, `nota`, `activo`, `tipo`, `datos` (unión por `tipo`), `orden` |
| `entities/proveedor.ts` | `razonSocial`, `ruc`, `domicilio`, `telefonoAtencion`, `correoAtencion` |
| `entities/feriado.ts` | `fecha` (`DiaLima`), `nombre` |

### 4.2 Servicios de dominio (`domain/services`)

**`reemplazo-de-lista.ts`**: regla común a los cuatro `PUT` de listas. Entrada: lista guardada (ids) y lista recibida (cada ítem con `id` opcional). Salida: `{ crear, actualizar, borrar }`.
1. Un `id` recibido que no está guardado → error de validación en `N.id`: "Ese elemento ya no existe. Recarga la página.".
2. Ids repetidos en la entrada → error en la lista.
3. Ítems sin `id` → `crear`, con id generado por `generarIdConfiguracion`.
4. Guardados que no vienen → `borrar`.
5. `orden` = posición en la lista recibida (zonas, puntos y métodos).

**`generar-id-configuracion.ts`** (función pura):
- Franja: `"<inicio>-<fin>"` (por ejemplo `12:00-12:30`).
- Zona, punto y método: `normalizarClave(nombre)`, cambiando todo lo que no sea `[a-z0-9]` por `-`, sin guiones al inicio ni al final y cortado a 36 caracteres. Si queda vacío, usa `zona`, `recojo` o `metodo`.
- Si el id ya está ocupado (guardado o asignado en la misma petición), agrega `-2`, `-3`… hasta encontrar uno libre.
- El id **no cambia** al editar el ítem, aunque cambie el horario o el nombre.

**`reglas-configuracion.ts`**: validaciones de lista, con los mensajes del contrato del admin:

| Regla | Ruta en `campos` | Mensaje |
|---|---|---|
| `horaFin` ≤ `horaInicio` | `horaFin` | "La hora de fin debe ser posterior a la de inicio." |
| Franja con `fin` ≤ `inicio` | `N.fin` | "La franja debe terminar después de empezar." |
| Ninguna franja activa | `franjas` | "Debe haber al menos una franja activa." |
| Dos franjas con el mismo `inicio-fin`, o ids repetidos | `franjas` | "Hay franjas repetidas." |
| Franja con id `inmediata` | `N.id` | "Ese identificador está reservado." |
| Ids de zona repetidos | `zonas` | "Hay zonas repetidas." |
| Nombres de zona repetidos (`normalizarClave`) | `zonas` | "Hay zonas con el mismo nombre." |
| Caja de zona invertida | `N.limites` | "Los límites de la zona están invertidos." |
| Ids de punto repetidos | `puntosRecojo` | "Hay puntos de recojo repetidos." |
| Nombres de punto repetidos | `puntosRecojo` | "Hay puntos de recojo con el mismo nombre." |
| Ningún punto `activo` | `puntosRecojo` | "Debe haber al menos un punto de recojo activo." |
| Punto activo sin coordenadas, o solo una de las dos | `N.lat` | "Marca la ubicación del punto de recojo." |
| Ningún método activo | `metodosPago` | "Debe haber al menos un método de pago activo." |
| Ids de método repetidos | `metodosPago` | "Hay métodos repetidos." |
| Nombres de método repetidos | `metodosPago` | "Hay métodos de pago con el mismo nombre." |
| Datos que no corresponden al `tipo` (falta uno obligatorio o sobra uno del otro tipo) | `N.datos` | "Completa los datos del método según su tipo." |
| Feriado fuera del año pedido | `feriados.N.fecha` | "La fecha no es del año {anio}." |
| Feriados con la misma fecha | `feriados` | "Hay feriados repetidos." |

Mínimos y máximos (422 `VALIDACION` en la lista): franjas 1–12, zonas 1–20, puntos 1–10, métodos 1–10, feriados 0–30.

### 4.3 Errores

| Clase | `codigo` | HTTP | Cuándo |
|---|---|---|---|
| `ErrorValidacion` (shared) | `VALIDACION` | 422 | Reglas de §4.2 con `campos` |
| `ErrorZonaConDirecciones` extiende `ErrorConflicto` | `CONFLICTO` | 409 | Se quita una zona que tiene direcciones de clientes. Mensaje: "La zona «{nombre}» tiene direcciones de clientes guardadas. Desactívala en lugar de quitarla." `campos.zonas` con el mismo texto |

### 4.4 Evento

`ConfiguracionCambiada` (`configuracion.cambiada`), agregado `configuracion`, `agregadoId = "1"`, `datos = { bloque: "pedidos" | "franjas" | "zonas" | "puntos-recojo" | "metodos-pago" | "proveedor" | "feriados", version: number, anio: number | null }` (`anio` solo en feriados). Sin PII.

## 5 · Casos de uso (`application/use-cases`)

Todos reciben `actor` (rol `administrador`, lo garantiza el guard) y corren en una transacción de `UnidadDeTrabajo` que empieza con `SELECT id FROM configuracion WHERE id = 1 FOR UPDATE` (`$queryRaw`), así dos administradores que guardan a la vez no se pisan a medias. Al confirmar, invalidan la caché local (`Cache.invalidar`) y el evento invalida las demás instancias.

| Caso de uso | Entrada | Pasos | Eventos | Errores |
|---|---|---|---|---|
| `ObtenerConfiguracionAdminUseCase` | — | Lee configuración, franjas, zonas, puntos y métodos sin caché (el admin ve siempre lo último) | — | — |
| `GuardarHorarioPedidosUseCase` | `HorarioPedidosDto` | Valida `HorarioPedidos`; actualiza las 5 columnas, `version + 1` y `actualizado_por_id`; auditoría `configuracion.pedidos.guardar`; outbox | `configuracion.cambiada` (`pedidos`) | 422 |
| `GuardarFranjasUseCase` | `{ franjas }` | Reglas §4.2; `reemplazoDeLista`; borra todas las franjas del bloque y las vuelve a insertar con `createMany` (no hay llaves foráneas hacia `franjas`, y así no choca el único `(inicio, fin)` al intercambiar horarios); `version + 1`; auditoría; outbox | `configuracion.cambiada` (`franjas`) | 422 |
| `GuardarZonasUseCase` | `{ zonas }` | Reglas §4.2; `reemplazoDeLista`; borra una por una, en orden, las zonas de `borrar`; si Postgres rechaza un borrado por la llave foránea (`23503`, Prisma `P2003`) → 409 `ErrorZonaConDirecciones` con el nombre de esa zona y se revierte toda la transacción; pone `nombre_clave = 'tmp:' \|\| id` en las que se actualizan (evita choques del único al intercambiar nombres); actualiza; crea las nuevas; `version + 1`; auditoría; outbox | `configuracion.cambiada` (`zonas`) | 422, 409 |
| `GuardarPuntosRecojoUseCase` | `{ puntosRecojo }` | Reglas §4.2; `reemplazoDeLista`; borra todo y vuelve a insertar (sin llaves foráneas: los pedidos copian nombre, dirección y coordenadas); `version + 1`; auditoría; outbox | `configuracion.cambiada` (`puntos-recojo`) | 422 |
| `GuardarMetodosPagoUseCase` | `{ metodosPago }` | Reglas §4.2; coherencia por `tipo`; `reemplazoDeLista`; borra todo y vuelve a insertar (los pedidos copian `metodo_pago_id` y `metodo_pago_nombre`); guarda en `null` las columnas del otro tipo; `version + 1`; auditoría; outbox | `configuracion.cambiada` (`metodos-pago`) | 422 |
| `GuardarProveedorUseCase` | `ProveedorConfigDto` | Valida; actualiza `razon_social`, `ruc`, `domicilio_fiscal`, `telefono_atencion`, `correo_atencion`; `version + 1`; auditoría; outbox | `configuracion.cambiada` (`proveedor`) | 422 |
| `ObtenerFeriadosUseCase` | `anio` | `SELECT fecha, nombre FROM feriados WHERE fecha BETWEEN 'anio-01-01' AND 'anio-12-31' ORDER BY fecha` | — | 422 (`anio`) |
| `GuardarFeriadosUseCase` | `anio`, `{ feriados }` | Reglas §4.2; borra los feriados de ese año y crea los recibidos; `version + 1`; auditoría; outbox | `configuracion.cambiada` (`feriados`, `anio`) | 422 |
| `ObtenerConfigEntregaUseCase` | — | Snapshot de caché (§7.3) + `Reloj.horaLima()` → `ConfigEntregaDto` (§6.3) | — | — |
| `ObtenerDatosPagoUseCase` | — | Snapshot → métodos activos por `orden` → `DatosPagoDto` | — | — |
| `ObtenerProveedorUseCase` | — | Caché `proveedor` → `ProveedorDto` | — | — |

Auditoría (`RegistroAuditoria.registrar` dentro de la `tx`): `actorId`, `actorRol = "administrador"`, `accion = "configuracion.<bloque>.guardar"`, `recurso = "configuracion"`, `recursoId = "1"` (o el año en feriados), `datos = { version, ids: [...] }`. Sin datos de cuentas ni teléfonos.

## 6 · Endpoints

### 6.1 Tabla

| Método | Ruta (`/api/v1` +) | Roles | Entrada | Salida |
|---|---|---|---|---|
| `GET` | `/admin/configuracion` | administrador | — | `200 ConfiguracionDto` |
| `PUT` | `/admin/configuracion/pedidos` | administrador | `HorarioPedidosDto` | `200 ConfiguracionDto` |
| `PUT` | `/admin/configuracion/franjas` | administrador | `{ franjas: FranjaEntradaDto[] }` | `200 ConfiguracionDto` |
| `PUT` | `/admin/configuracion/zonas` | administrador | `{ zonas: ZonaEntradaDto[] }` | `200 ConfiguracionDto` |
| `PUT` | `/admin/configuracion/puntos-recojo` | administrador | `{ puntosRecojo: PuntoRecojoEntradaDto[] }` | `200 ConfiguracionDto` |
| `PUT` | `/admin/configuracion/metodos-pago` | administrador | `{ metodosPago: MetodoPagoEntradaDto[] }` | `200 ConfiguracionDto` |
| `PUT` | `/admin/configuracion/proveedor` | administrador | `ProveedorConfigDto` | `200 ConfiguracionDto` |
| `GET` | `/admin/configuracion/feriados?anio=` | administrador | `anio` entero 2020–2100 (obligatorio) | `200 FeriadosDelAnioDto` |
| `PUT` | `/admin/configuracion/feriados?anio=` | administrador | `{ feriados: FeriadoDto[] }` | `200 FeriadosDelAnioDto` |
| `GET` | `/config/entrega` | público | — | `200 ConfigEntregaDto` |
| `GET` | `/config/proveedor` | público | — | `200 ProveedorDto` |
| `GET` | `/pagos/datos` | cliente | — | `200 DatosPagoDto` |

`cocinero` y `repartidor` reciben 403 `SIN_PERMISO` en `/admin/configuracion*`. `/pagos/datos` exige sesión de cliente (401 sin sesión; 403 con sesión de equipo).

### 6.2 DTO del admin (contrato nuevo, ampliado)

`IdConfig` = `^[a-z0-9:-]{1,40}$`. `Hora` = `^([01]\d|2[0-3]):([0-5]\d)$`.

```ts
type HorarioPedidosDto = {
  horaInicio: Hora;
  horaFin: Hora;
  entregaInmediataMin: "25-35" | "35-45" | "45-60";
  inmediataActiva: boolean;
  porcionBebidaMl: number;
};

type FranjaDto = { id: IdConfig; inicio: Hora; fin: Hora; activa: boolean };

type LimitesZonaDto = { latMin: number; latMax: number; lngMin: number; lngMax: number };

type ZonaDto = {
  id: IdConfig;
  nombre: string;
  distrito: string;
  provincia: string;
  costoCentimos: number;
  activa: boolean;
  limites: LimitesZonaDto;
};

type PuntoRecojoDto = {
  id: IdConfig;
  nombre: string;
  direccion: string;
  estado: "activo" | "proximamente";
  lat: number | null;
  lng: number | null;
};

type DatosBilleteraDto = { numero: string; titular: string };

type DatosTransferenciaDto = { banco: string; cuenta: string; cci: string; razonSocial: string };

type MetodoPagoDto =
  | { id: IdConfig; nombre: string; nota: string; activo: boolean; tipo: "billetera"; datos: DatosBilleteraDto }
  | { id: IdConfig; nombre: string; nota: string; activo: boolean; tipo: "transferencia"; datos: DatosTransferenciaDto };

type ProveedorConfigDto = {
  razonSocial: string;
  ruc: string;
  domicilio: string;
  telefonoAtencion: string;
  correoAtencion: string;
};

type ConfiguracionDto = {
  pedidos: HorarioPedidosDto;
  franjas: FranjaDto[];
  zonas: ZonaDto[];
  puntosRecojo: PuntoRecojoDto[];
  metodosPago: MetodoPagoDto[];
  proveedor: ProveedorConfigDto;
};

type FranjaEntradaDto = Omit<FranjaDto, "id"> & { id?: IdConfig };
type ZonaEntradaDto = Omit<ZonaDto, "id"> & { id?: IdConfig };
type PuntoRecojoEntradaDto = Omit<PuntoRecojoDto, "id"> & { id?: IdConfig };
type MetodoPagoEntradaDto = Omit<MetodoPagoDto, "id"> & { id?: IdConfig };

type FeriadoDto = { fecha: string; nombre: string };
type FeriadosDelAnioDto = { anio: number; feriados: FeriadoDto[] };
```

Límites (class-validator; todo texto con `trim` y sin `<`, `>` ni caracteres de control):

| Campo | Regla |
|---|---|
| `horaInicio`, `horaFin`, `inicio`, `fin` | `Hora` |
| `porcionBebidaMl` | entero 50–1000 |
| `zona.nombre` | 2–60 |
| `zona.distrito`, `zona.provincia` | 1–60 |
| `zona.costoCentimos` | entero 0–5000 |
| `limites.latMin`, `latMax` | número −90 a 90, hasta 6 decimales |
| `limites.lngMin`, `lngMax` | número −180 a 180, hasta 6 decimales |
| `punto.nombre` | 2–60 |
| `punto.direccion` | 2–160 |
| `punto.lat`, `punto.lng` | número o `null`, rangos de arriba |
| `metodo.nombre` | 2–40 |
| `metodo.nota` | 0–160 |
| `datos.numero` | `^[0-9 ]{9,15}$` |
| `datos.titular`, `datos.razonSocial` | 1–80 |
| `datos.banco` | 1–60 |
| `datos.cuenta`, `datos.cci` | `^[0-9-]{6,30}$` |
| `proveedor.razonSocial` | 2–160 |
| `proveedor.ruc` | `^\d{11}$` |
| `proveedor.domicilio` | 5–200 |
| `proveedor.telefonoAtencion` | `^[0-9 ]{6,20}$` |
| `proveedor.correoAtencion` | correo válido, ≤ 254 |
| `feriado.fecha` | `YYYY-MM-DD` que existe |
| `feriado.nombre` | 2–80 |

El DTO de entrada de `datos` en class-validator es una sola clase `DatosMetodoPagoEntradaDto` con los seis campos opcionales y `@ValidateIf` según `tipo`; la coherencia (que no sobren los del otro tipo) la revisa el dominio (§4.2).

Ejemplo de `GET /admin/configuracion` con la semilla demo:

```json
{
  "pedidos": { "horaInicio": "08:00", "horaFin": "11:00", "entregaInmediataMin": "35-45", "inmediataActiva": false, "porcionBebidaMl": 250 },
  "franjas": [
    { "id": "12:00-12:30", "inicio": "12:00", "fin": "12:30", "activa": true },
    { "id": "14:00-14:30", "inicio": "14:00", "fin": "14:30", "activa": false }
  ],
  "zonas": [
    { "id": "chiclayo", "nombre": "Chiclayo (cercado)", "distrito": "Chiclayo", "provincia": "Chiclayo", "costoCentimos": 500, "activa": true, "limites": { "latMin": -6.87, "latMax": -6.68, "lngMin": -79.92, "lngMax": -79.78 } }
  ],
  "puntosRecojo": [
    { "id": "local-centro", "nombre": "Local Ambrosía · Centro", "direccion": "Av. Balta 1020, Chiclayo", "estado": "activo", "lat": -6.7737, "lng": -79.8392 }
  ],
  "metodosPago": [
    { "id": "yape", "nombre": "Yape", "nota": "Pagas desde tu app Yape", "activo": true, "tipo": "billetera", "datos": { "numero": "999 888 777", "titular": "Ambrosía Comida Casera" } },
    { "id": "transferencia", "nombre": "Transferencia bancaria", "nota": "Desde tu banco a nuestra cuenta", "activo": true, "tipo": "transferencia", "datos": { "banco": "Banco Ejemplo", "cuenta": "000-0000000-0-00", "cci": "000-000-000000000000-00", "razonSocial": "Ambrosía Comida Casera S.A.C." } }
  ],
  "proveedor": { "razonSocial": "Ambrosía Comida Casera S.A.C. (ficticio)", "ruc": "[RUC]", "domicilio": "Av. Balta 1020, Chiclayo, Lambayeque", "telefonoAtencion": "123 123 123", "correoAtencion": "atencion@ambrosia.pe" }
}
```

(El ejemplo recorta listas; la semilla trae todo lo de la SPEC 03 §7.2.) La lectura no valida `ruc` con el patrón de 11 dígitos, para que la semilla `[RUC]` se muestre y el administrador la corrija.

### 6.3 DTO de la web del cliente (contrato nuevo)

```ts
type ConfigEntregaDto = {
  horaInicioPedidos: Hora;
  horaLimitePedidos: Hora;
  pedidosAbiertos: boolean;
  telefonoAtencion: string;
  franjas: { id: IdConfig; inicio: Hora; fin: Hora }[];
  inmediata: { minimoMin: number; maximoMin: number } | null;
  zonasReparto: {
    id: IdConfig;
    distrito: string;
    provincia: string;
    activa: boolean;
    costoDeliveryCentimos: number;
    limites: LimitesZonaDto;
  }[];
  localRecojo: { nombre: string; direccion: string; lat: number; lng: number };
  puntosRecojoProximamente: number;
};

type DatosMetodoDto =
  | { id: IdConfig; tipo: "billetera"; titulo: string; descripcion: string; numero: string; titular: string }
  | { id: IdConfig; tipo: "transferencia"; titulo: string; descripcion: string; banco: string; cuenta: string; cci: string; razonSocial: string };

type DatosPagoDto = { metodos: DatosMetodoDto[] };

type ProveedorDto = {
  razonSocial: string;
  ruc: string;
  domicilio: string;
  telefonoAtencion: string;
  correoAtencion: string;
};
```

Construcción de `ConfigEntregaDto` (presentador `config-entrega.presenter.ts`):

| Campo | Origen |
|---|---|
| `horaInicioPedidos` | `hora_inicio_pedidos` |
| `horaLimitePedidos` | `hora_fin_pedidos` |
| `pedidosAbiertos` | `HorarioPedidos.estanAbiertos(Reloj.horaLima(), ignorar)`, donde `ignorar = ignorar_horario && NODE_ENV !== "production"`. Se calcula en cada petición; nunca se cachea |
| `telefonoAtencion` | `telefono_atencion` |
| `franjas` | Franjas con `activa = true`, ordenadas por `inicio`, sin `activa` (1–12) |
| `inmediata` | `inmediata_activa ? { minimoMin, maximoMin } del rango : null` (por ejemplo `35-45` → `{ "minimoMin": 35, "maximoMin": 45 }`) |
| `zonasReparto` | Todas las zonas por `orden`, con `costoDeliveryCentimos = costo_centimos` y `limites` desde las 4 columnas. La web filtra `activa` |
| `localRecojo` | Primer punto con `estado = activo` por `orden` (la regla §4.2 garantiza que existe y que tiene coordenadas) |
| `puntosRecojoProximamente` | Cantidad de puntos con `estado = proximamente` |

Construcción de `DatosPagoDto`: métodos con `activo = true` por `orden`; `titulo = nombre`, `descripcion = nota` y los datos de su tipo aplanados.

Cabeceras:
- `GET /config/entrega`: `Cache-Control: no-cache` (cambia con la hora).
- `GET /config/proveedor`: `Cache-Control: public, max-age=300`.
- `GET /pagos/datos`: `Cache-Control: private, no-cache`.

### 6.4 Errores por endpoint

| Endpoint | 401 | 403 | 422 | 409 |
|---|---|---|---|---|
| `GET /admin/configuracion` | sin sesión | no administrador | — | — |
| `PUT .../pedidos` | sí | sí | forma, `horaFin` | — |
| `PUT .../franjas` | sí | sí | forma, mínimos/máximos, `N.id` inexistente o reservado, `N.fin`, sin activa, repetidas | — |
| `PUT .../zonas` | sí | sí | forma, mínimos/máximos, `N.id`, `N.limites`, repetidas | zona quitada con direcciones |
| `PUT .../puntos-recojo` | sí | sí | forma, `N.id`, `N.lat`, sin activo, repetidos | — |
| `PUT .../metodos-pago` | sí | sí | forma, `N.id`, `N.datos`, sin activo, repetidos | — |
| `PUT .../proveedor` | sí | sí | forma (`ruc`, `correoAtencion`…) | — |
| `GET/PUT .../feriados` | sí | sí | `anio` ausente o fuera de 2020–2100, `feriados.N.fecha`, repetidos | — |
| `GET /config/entrega`, `/config/proveedor` | — | — | — | — |
| `GET /pagos/datos` | sin sesión | sesión de equipo | — | — |

`PUT` sin `X-CSRF-Token` válido → 403 `CSRF_INVALIDO` (guard global de la SPEC 02).

## 7 · Infraestructura

### 7.1 Estructura

```
src/modules/configuracion/
  domain/
    entities/
    value-objects/
    services/
    errors/
    events/configuracion-cambiada.event.ts
    repositories/repositorio-configuracion.ts
  application/
    use-cases/
    dto/
    public/consulta-configuracion.ts
    event-handlers/invalidar-cache-configuracion.handler.ts
  infrastructure/
    persistence/prisma-configuracion.repository.ts
    persistence/configuracion.mapper.ts
    adapters/consulta-configuracion.adapter.ts
    http/configuracion-admin.controller.ts
    http/configuracion-publica.controller.ts
    http/pagos-datos.controller.ts
    http/dto/
    http/presenters/
    configuracion.module.ts
```

### 7.2 Repositorio (`PrismaConfiguracionRepository`)

`leerTodo(tx?)`: cuatro lecturas en `Promise.all` (fuera de transacción) o en serie (dentro de `tx`):

```ts
prisma.configuracion.findUniqueOrThrow({
  where: { id: 1 },
  select: {
    horaInicioPedidos: true, horaFinPedidos: true, entregaInmediata: true, inmediataActiva: true,
    telefonoAtencion: true, porcionBebidaMl: true, ignorarHorario: true, razonSocial: true, ruc: true,
    domicilioFiscal: true, correoAtencion: true, versionConsentimiento: true, version: true,
  },
});
prisma.franja.findMany({ select: { id: true, inicio: true, fin: true, activa: true }, orderBy: { inicio: "asc" } });
prisma.zonaReparto.findMany({
  select: { id: true, nombre: true, distrito: true, provincia: true, costoCentimos: true, activa: true, latMin: true, latMax: true, lngMin: true, lngMax: true, orden: true },
  orderBy: { orden: "asc" },
});
prisma.puntoRecojo.findMany({ select: { id: true, nombre: true, direccion: true, lat: true, lng: true, estado: true, orden: true }, orderBy: { orden: "asc" } });
prisma.metodoPago.findMany({
  select: { id: true, nombre: true, nota: true, activo: true, tipo: true, numero: true, titular: true, banco: true, cuenta: true, cci: true, razonSocial: true, orden: true },
  orderBy: { orden: "asc" },
});
```

Otros métodos:
- `borrarZona(id, tx)`: `prisma.zonaReparto.delete({ where: { id } })`. Un error `P2003` (código de Postgres `23503`, llave foránea de `direcciones_entrega.zona_id` con `RESTRICT`) se traduce a `ErrorZonaConDirecciones`. `configuracion` no lee `direcciones_entrega`.
- `bloquear(tx)`: `SELECT id FROM configuracion WHERE id = 1 FOR UPDATE`.
- `subirVersion(actorId, tx)`: `update({ where: { id: 1 }, data: { version: { increment: 1 }, actualizadoPorId }, select: { version: true } })`.
- `feriadosDelAnio(anio)`: `findMany({ where: { fecha: { gte, lte } }, select: { fecha: true, nombre: true }, orderBy: { fecha: "asc" } })`.

`Decimal` de Prisma → `number` con `Number(valor.toString())` en el mapeador. Las fechas `@db.Date` → `YYYY-MM-DD` con `formatInTimeZone(fecha, "UTC", "yyyy-MM-dd")` (Prisma devuelve las `date` a medianoche UTC).

### 7.3 Caché

| Clave | TTL | Contenido | Se invalida con |
|---|---|---|---|
| `config:actual` | 300 s | Snapshot inmutable de `leerTodo()` mapeado a objetos de dominio | Cualquier bloque menos `feriados` |
| `proveedor` | 3600 s | `ProveedorDto` | Bloque `proveedor` |
| `feriados:<anio>` | 86400 s | `Set<string>` de fechas | Bloque `feriados` con ese `anio` |

- Escritura: el caso de uso invalida en su instancia después de confirmar la transacción.
- Otras instancias: `InvalidarCacheConfiguracionHandler` se suscribe a `configuracion.cambiada` con la suscripción `instancia-<id>` (SPEC 02 §6.3) e invalida según `bloque`. Es idempotente por naturaleza (invalidar dos veces no hace daño), así que no usa `eventos_procesados`.
- La caché deduplica cargas concurrentes (`obtenerO`), así que 100 peticiones a `/config/entrega` tras invalidar hacen una sola lectura.

### 7.4 Puerto público (`application/public/consulta-configuracion.ts`)

Símbolo `CONSULTA_CONFIGURACION`. Solo lecturas, siempre desde la caché.

```ts
export interface FranjaVigente { id: string; etiqueta: string; inicio: string; fin: string }
export interface ZonaVigente {
  id: string; nombre: string; distrito: string; provincia: string;
  costoCentimos: number; activa: boolean;
}
export interface LocalVigente { id: string; nombre: string; direccion: string; lat: number; lng: number }
export interface MetodoPagoVigente { id: string; nombre: string; tipo: "billetera" | "transferencia" }
export interface EstadoPedidos {
  horaInicio: string; horaLimite: string; abiertos: boolean; telefonoAtencion: string;
}

export interface ConsultaConfiguracion {
  estadoPedidos(): Promise<EstadoPedidos>;
  franjasActivas(): Promise<FranjaVigente[]>;
  franjaPorId(id: string): Promise<FranjaVigente | null>;
  zonaActivaQueContiene(lat: number, lng: number): Promise<ZonaVigente | null>;
  zonaPorId(id: string): Promise<ZonaVigente | null>;
  distritosActivos(): Promise<string[]>;
  localRecojo(): Promise<LocalVigente>;
  metodoPagoActivoPorId(id: string): Promise<MetodoPagoVigente | null>;
  feriadosDelAnio(anio: number): Promise<Set<string>>;
  porcionBebidaMl(): Promise<number>;
  proveedor(): Promise<ProveedorDto>;
  versionConsentimiento(): Promise<string>;
}
```

Reglas:
- `estadoPedidos`: misma regla que `pedidosAbiertos` (§6.3), con `Reloj`; se calcula en cada llamada sobre el snapshot cacheado. Lo usan la SPEC 12 (menú del cliente) y la SPEC 13 (crear pedido).
- `franjasActivas`: franjas con `activa = true`, ordenadas por `inicio`, con su `etiqueta`. No incluye la inmediata. Lo usa la SPEC 15 (resumen por franja).
- `franjaPorId(id)`:
  - Franja activa → `{ id, etiqueta: "12:00 – 12:30", inicio, fin }`.
  - `"inmediata"` con `inmediata_activa` → `inicio` = hora de Lima + `minimoMin` y `fin` = hora de Lima + `maximoMin`, cada una redondeada hacia arriba al múltiplo de 5 minutos; `etiqueta = "Inmediata"`. Si `fin` pasa de `23:55` o `fin ≤ inicio` (el cálculo cruza la medianoche), devuelve `null`: la Inmediata no se ofrece y la SPEC 13 la rechaza con 422 `FranjaInvalida`.
  - Inactiva, inexistente o inmediata apagada → `null`.
- `zonaActivaQueContiene`: primera zona activa por `orden` cuya caja contiene el punto (bordes incluidos). Las cajas pueden solaparse; manda el orden.
- `zonaPorId`: devuelve la zona aunque esté inactiva (la SPEC 13 decide con `activa`).
- `distritosActivos`: distritos de las zonas activas, en orden y sin repetir. Lo usa la SPEC 09 para el mensaje "Aún no llegamos a esa zona…".
- `metodoPagoActivoPorId`: `null` si no existe o está inactivo.
- `feriadosDelAnio`: caché `feriados:<anio>`. Lo usa la SPEC 17 (15 días hábiles).
- `versionConsentimiento`: `version_consentimiento` del snapshot. Lo usa la SPEC 09.

### 7.5 Módulo Nest

- `ConfiguracionModule` exporta solo `CONSULTA_CONFIGURACION`.
- Casos de uso con `useFactory` e inyección de `REPOSITORIO_CONFIGURACION`, `UNIDAD_DE_TRABAJO`, `OUTBOX`, `CACHE`, `RELOJ`, `REGISTRO_AUDITORIA` y `GENERADOR_ID`.
- Controladores:
  - `ConfiguracionAdminController` con `@Roles("administrador")`.
  - `ConfiguracionPublicaController` (`/config/entrega`, `/config/proveedor`) con `@Publica()`.
  - `PagosDatosController` (`/pagos/datos`) con `@Roles("cliente")`.

## 8 · Rendimiento

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 03 | Sin llamadas duplicadas | `ConfigEntregaDto` trae todo lo de Mi pedido, Dirección y Pago en una sola respuesta. Los `PUT` devuelven la configuración completa | e2e: el `PUT` responde el bloque actualizado sin un `GET` extra |
| 09 | Compresión | `GET /admin/configuracion` pasa de 1 KB y sale con Brotli | e2e con `Accept-Encoding: br` |
| 10 | Caché | `config:actual` 300 s, `proveedor` 3600 s, `feriados:<anio>` 86400 s, invalidación por evento | Unitaria: 50 llamadas a `/config/entrega` = 1 lectura del repositorio; tras un `PUT`, la siguiente lectura ve el cambio |
| 16 | Paralelo | `leerTodo` con `Promise.all` fuera de transacción | Traza: las 5 consultas se solapan |
| 24 | Columnas | `select` de §7.2 | Revisión del log de Prisma |
| 28 | Varias instancias | Invalidación en cada instancia por `configuracion.cambiada` | Integración: dos apps en el mismo Postgres; un `PUT` en una invalida la otra en < 5 s |

No aplican: #05 (listas de ≤ 20 elementos), #08 (sin relaciones anidadas), #17 (tablas pequeñas, sin índices extra).

## 9 · Seguridad

- Roles: `/admin/configuracion*` solo `administrador`; `/pagos/datos` solo `cliente`; `/config/entrega` y `/config/proveedor` públicos (sin datos personales; el teléfono y el RUC del negocio son públicos por ley).
- `PUT` con CSRF (doble envío + `Origin`).
- Validación completa en el servidor (§6.2). `forbidNonWhitelisted` rechaza campos de más.
- Textos sin `<`, `>` ni caracteres de control (`TextoSeguro`).
- Auditoría de cada `PUT` (quién, cuándo, qué bloque, versión). Los números de cuenta no van a la auditoría ni a los logs.
- `ignorar_horario` no tiene efecto con `NODE_ENV=production`, aunque la columna quede en `true`.
- Los datos de pago se sirven solo a clientes con sesión, para no exponerlos a bots.

## 10 · Uso en las webs

La conexión real se hace en la SPEC 19 (cliente) y la SPEC 20 (admin). Aquí solo se mapea.

### 10.1 `ambrosia-admin`

| Archivo | `// TODO:` que se resuelve | Endpoint |
|---|---|---|
| `src/modulos/configuracion/infraestructura/fabrica-repositorio-configuracion.ts:6` | "devolver crearRepositorioConfiguracionHttp() (GET y PUT /admin/configuracion/..., specs-backend/admin/BACKEND.md §4) cuando USAR_MOCKS sea false (SPEC 20)." | Todos los de §6.1 del admin |
| `src/modulos/configuracion/infraestructura/mocks/repositorio-configuracion-mock.ts:14` | "GET /admin/configuracion" | `GET /admin/configuracion` |
| `…/repositorio-configuracion-mock.ts:19` | "PUT /admin/configuracion/pedidos" | `PUT /admin/configuracion/pedidos` |
| `…/repositorio-configuracion-mock.ts:26` | "PUT /admin/configuracion/franjas" | `PUT /admin/configuracion/franjas` |
| `…/repositorio-configuracion-mock.ts:33` | "PUT /admin/configuracion/zonas" | `PUT /admin/configuracion/zonas` |
| `…/repositorio-configuracion-mock.ts:40` | "PUT /admin/configuracion/puntos-recojo" | `PUT /admin/configuracion/puntos-recojo` |
| `…/repositorio-configuracion-mock.ts:47` | "PUT /admin/configuracion/metodos-pago" | `PUT /admin/configuracion/metodos-pago` |
| `src/mock-server/seed.ts:56` | "reemplazar por GET /admin/configuracion del backend …; los montos de zonas y el horario son de ejemplo (pendientes P3 y P4)." | Semilla del backend (SPEC 03 §7.2); el archivo se borra con el mock |

Cambios de contrato en `src/api/configuracion.contrato.ts` (SPEC 20):
- Ids de franja, zona, punto y método con `^[a-z0-9:-]{1,40}$` (hoy `esquemaId`, que no acepta `:` y rechazaría `12:00-12:30`).
- `HorarioPedidosDto` + `inmediataActiva` y `porcionBebidaMl`.
- `ZonaDto` + `distrito`, `provincia` y `limites`.
- `PuntoRecojoDto` + `lat` y `lng` (`number | null`), con la regla de punto activo.
- `MetodoPagoDto` + `tipo` y `datos`. Se borra `METODOS_PAGO` de este contrato.
- `ConfiguracionDto` + `proveedor`.
- Endpoints nuevos: `guardarProveedor`, `obtenerFeriados` y `guardarFeriados` en `src/api/endpoints.ts`.
- Formularios del admin con los campos nuevos, bloque "Datos del negocio" y pantalla de feriados.

### 10.2 `ambrosia-frontend`

| Archivo | `// TODO:` que se resuelve | Endpoint |
|---|---|---|
| `src/modulos/pedido/infraestructura/fabrica-repositorio-entrega.ts:6` | "devolver crearRepositorioEntregaHttp() (GET /config/entrega, …) cuando USAR_MOCKS sea false (SPEC 16)." | Solo la parte `GET /config/entrega`. Dirección y geocodificación: SPEC 09 |
| `src/mock-server/handlers/pagos.ts:7` | "el backend devolverá las cuentas reales de Ambrosía en GET /pagos/datos (SPEC 16)." | `GET /pagos/datos` |
| `src/modulos/pago/infraestructura/fabrica-repositorio-pagos.ts:6` | "devolver crearRepositorioPagosHttp() (GET /pagos/datos y POST /pedidos …) cuando USAR_MOCKS sea false (SPEC 16)." | Solo `GET /pagos/datos`. `POST /pedidos`: SPEC 13 |
| `src/mock-server/calculos/feriados-peru.ts:1` | "el backend real mantendrá la lista oficial de feriados nacionales por año (SPEC 16)." | Tabla `feriados` + `PUT /admin/configuracion/feriados`; la usa la SPEC 17 |
| `src/modulos/legal/infraestructura/fabrica-repositorio-reclamaciones.ts:6` | "devolver crearRepositorioReclamacionesHttp() (POST /reclamaciones … y GET /config/proveedor) cuando USAR_MOCKS sea false (SPEC 16)." | Solo `GET /config/proveedor`. `POST /reclamaciones`: SPEC 17 |

Cambios de contrato en la web del cliente (SPEC 19):
- `pedido.contrato.ts`:
  - `ConfigEntregaDto` + `horaInicioPedidos` y `inmediata: { minimoMin, maximoMin } | null`; se quita `ignorarHorarioDemo` (en desarrollo, la semilla demo abre el horario desde el servidor).
  - `LocalRecojoDto.direccion` pasa de máximo 120 a 160 (el admin guarda hasta 160).
  - Los ids de franjas, zonas, puntos y métodos usan `^[a-z0-9:-]{1,40}$`, igual que en el admin. El id de franja es `HH:mm-HH:mm`.
  - `zonasReparto` admite como máximo 20 zonas (baja de 30 a 20, igual que el admin).
  - Mi pedido ofrece "Inmediata ({minimo}–{maximo} min)" cuando `inmediata` no es `null`, y envía `franjaId: "inmediata"`.
  - Con pedidos cerrados antes de `horaInicioPedidos`, el aviso dice desde qué hora se abre.
- `pago.contrato.ts`: `DatosMetodoDto` cambia `clave` por `id` + `tipo` (§6.3); `descripcion` admite de 0 a 160 caracteres; `metodos` de 1 a 10. Se borra `METODOS_PAGO`, y el dominio `pago/dominio/metodo-pago.ts` deja de ser una lista cerrada. `POST /pedidos` envía el `id` del método (SPEC 13).
- `reclamaciones.contrato.ts`: `ProveedorDto` no cambia.

## 11 · Pruebas

### 11.1 Unitarias (`domain` y `application`, con fakes y `RelojFijo`)

- `HorarioPedidos.estanAbiertos` con `08:00–11:00`:
  - `07:59` → `false`; `08:00` → `true`; `10:59` → `true`; `11:00` → `false`.
  - `ignorarHorario = true` a las `23:00` → `true`.
- `RangoEntregaInmediata("35-45")` → `{ minimoMin: 35, maximoMin: 45 }`.
- `franjaPorId("inmediata")` con `35-45` activa:
  - A las `10:02` → `inicio 10:40`, `fin 10:50`.
  - A las `23:30` → `null` (`fin` pasa de `23:55`).
  - A las `23:59` → `null` (`fin ≤ inicio` al cruzar la medianoche).
  - Con `inmediata_activa = false` → `null`.
- `CajaGeografica.contiene` con la caja de Chiclayo (`-6.87…-6.68`, `-79.92…-79.78`):
  - Carlos `(-6.7686, -79.8456)` → `true`.
  - Borde `(-6.87, -79.92)` → `true`.
  - `(-6.60, -79.85)` → `false`.
- `generarIdConfiguracion`:
  - Franja `12:00–12:30` → `12:00-12:30`.
  - Zona "José Leonardo Ortiz" → `jose-leonardo-ortiz`; otra igual en la misma petición → `jose-leonardo-ortiz-2`.
  - Nombre "¡¡!!" → `zona`.
- `reemplazoDeLista`: guardados `[a, b, c]`, recibidos `[{id: a}, {sin id}, {id: c}]` → crear 1, actualizar 2, borrar `b`; recibir `{id: x}` inexistente → `campos["1.id"]`.
- Reglas: cada fila de la tabla §4.2 con su `campos` y mensaje exactos.
- Coherencia de método: `tipo: "billetera"` con `datos.banco` → `campos["0.datos"]`.
- `GuardarZonasUseCase` con un repositorio fake cuyo `borrarZona("chiclayo")` lanza `ErrorZonaConDirecciones` y la lista sin `chiclayo` → 409 con "La zona «Chiclayo (cercado)» tiene direcciones…".
- Cada `Guardar*UseCase` registra una auditoría y un evento con `bloque` y `version` + 1.

### 11.2 Integración (Testcontainers)

- Intercambiar los nombres de dos zonas en un solo `PUT` funciona (no choca el único de `nombre_clave`).
- Intercambiar los horarios de dos franjas funciona.
- Quitar una zona sin direcciones la borra; con direcciones responde 409 y no cambia nada (rollback).
- Dos `PUT /franjas` concurrentes terminan con `version` + 2 y una de las dos listas completa (nunca una mezcla).
- `feriadosDelAnio(2026)` con la semilla → 16 fechas, la primera `2026-01-01`.

### 11.3 E2E

- `GET /admin/configuracion`: administrador 200; cocinero 403 `SIN_PERMISO`; sin sesión 401 `NO_AUTENTICADO`.
- `PUT /admin/configuracion/pedidos` con `horaFin: "07:00"` → 422 con `campos.horaFin = "La hora de fin debe ser posterior a la de inicio."`.
- `PUT /admin/configuracion/franjas` sin ninguna activa → 422 con `campos.franjas`.
- `PUT /admin/configuracion/puntos-recojo` con un punto activo sin `lat` → 422 `campos["0.lat"]`.
- `PUT /admin/configuracion/proveedor` con `ruc: "123"` → 422 `campos.ruc`.
- `GET /config/entrega` con la semilla demo (`ignorar_horario = true`, reloj a las 12:00):
  - `pedidosAbiertos = true`.
  - 4 franjas, `inmediata = { minimoMin: 35, maximoMin: 45 }` (la semilla demo enciende `inmediata_activa`, SPEC 03 §7.2).
  - `localRecojo.nombre = "Local Ambrosía · Centro"`.
  - `puntosRecojoProximamente = 2`.
  - `zonasReparto[0].costoDeliveryCentimos = 500`.
  - El cuerpo pasa `esquemaConfigEntregaDto` del contrato nuevo de la web.
- Mismo `GET` con `NODE_ENV=production` y reloj a las 12:00 → `pedidosAbiertos = false`.
- Tras `PUT .../pedidos` con `inmediataActiva: true`, `GET /config/entrega` devuelve `inmediata = { "minimoMin": 35, "maximoMin": 45 }` sin esperar el TTL.
- `GET /pagos/datos` como cliente → 3 métodos (`yape`, `plin`, `transferencia`); tras desactivar `plin` → 2. Con sesión de equipo → 403.
- `GET /config/proveedor` sin sesión → 200 con `Cache-Control: public, max-age=300`.
- `PUT /admin/configuracion/feriados?anio=2027` con una fecha `2026-12-25` → 422 `campos["feriados.0.fecha"]`.

## 12 · Criterios de aceptación

1. Los 12 endpoints de §6.1 responden con los DTO de §6.2 y §6.3 y los errores de §6.4.
2. Cada `PUT` reemplaza la lista completa, genera ids con la regla de §4.2 y responde la configuración completa.
3. Un id enviado que no existe responde 422, nunca se crea con ese id.
4. Quitar una zona con direcciones responde 409 y no cambia nada.
5. Ningún `PUT` deja la configuración sin franja activa, método activo, zona o punto de recojo activo.
6. `GET /config/entrega` refleja un cambio del admin en la siguiente petición en la misma instancia y en menos de 5 s en otra.
7. `pedidosAbiertos` sigue `horaInicio ≤ ahora < horaFin` en Lima, y `ignorar_horario` no tiene efecto en producción.
8. Cada `PUT` deja una fila en `auditoria` y un evento `configuracion.cambiada` en el outbox, y sube `configuracion.version`.
9. `ConsultaConfiguracion` está exportada y cubierta por pruebas unitarias con los casos de §11.1.
10. `pnpm verificar`, `pnpm test:integracion` y `pnpm test:e2e` en verde; cobertura ≥ 90 % en `domain` y `application` del módulo.

## 13 · Supuestos y pendientes

- **`telefonoAtencion` vive solo en el bloque `proveedor`**. Es una sola columna (`telefono_atencion`) y se edita en un solo formulario. `/config/entrega`, el menú y `/config/proveedor` lo leen de ahí.
- **`porcionBebidaMl` va en el bloque `pedidos`** (50–1000 ml, 250 por defecto). Lo lee la SPEC 12 con `porcionBebidaMl()`.
- **Franja inmediata como campo aparte** (`inmediata: { minimoMin, maximoMin } | null`), no como una franja con horas fijas: sus horas dependen del momento del pedido, y la SPEC 13 las calcula al crear el pedido con `franjaPorId("inmediata")`.
- **`ignorarHorarioDemo` sale del contrato de la web**. En desarrollo, la semilla pone `ignorar_horario = true` y el servidor ya responde `pedidosAbiertos = true`. En producción, la columna no tiene efecto.
- **Al menos un punto de recojo activo** (no solo "un punto"), porque `ConfigEntregaDto.localRecojo` es obligatorio en la web.
- **Zona con direcciones de clientes**: no se puede quitar (409); se desactiva. Las direcciones de una zona inactiva quedan guardadas, y la SPEC 13 rechaza el delivery hasta que el cliente elija otra.
- Quitar franjas, puntos o métodos no rompe pedidos: el pedido guarda copias (SPEC 03 §3). No se bloquea el borrado aunque haya pedidos de hoy.
- Sin control de versión optimista en los `PUT`: gana el último, serializado por el `FOR UPDATE`. Si el dueño lo pide, se agrega `version` a la entrada y 409 si no coincide.
- `version_consentimiento` se cambia con una migración de datos junto con los textos legales (SPEC 09 la lee). No hay endpoint para eso.
- **Decidido**: `configuracion` no lee `direcciones_entrega`. Quitar una zona con direcciones falla por la llave foránea `RESTRICT` (`23503`) y se responde 409 `ErrorZonaConDirecciones` con el mismo mensaje. Los borrados van uno por uno para poder nombrar la zona.
- Las cajas de zonas pueden solaparse; manda el `orden`. Si el dueño prefiere prohibirlo, es una regla más en §4.2.
- Montos, cuentas, RUC y local reales: pendiente P4 del cerebro. Se cargan desde el admin.
