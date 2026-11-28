# SPEC 13 · Pedidos del cliente, comprobante y notificaciones

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 02, 03, 05, 07, 09, 10, 12 · Cerebro: §3.3 (módulos `pedidos`, `pagos`, `notificaciones`), §4, §5, §6, §7, §8

## 1 · Objetivo

Permitir que el cliente haga su pedido del día con la captura del pago, lo siga hasta la entrega, vea su historial por mes, reenvíe la captura si el pago fue rechazado y reciba notificaciones de cada cambio.

El servidor **revalida todo**: sesión, plan, Control Diario de hoy, horario, plato y opciones del menú de hoy, franja, zona, método de pago, comprobante y un pedido por día. También **calcula todo**: porción, gramos, kcal, macros, precios, costo de entrega, total, cambios y detalle. Nada de lo que envía la web sobre dinero o gramos se usa.

Al terminar esta spec:

- `POST /api/v1/pedidos` crea el pedido `AM-NNNN` con su comprobante en una sola transacción.
- `GET /api/v1/me/pedidos/activo` y `GET /api/v1/me/pedidos?mes=` responden con los DTO de la web.
- `POST /api/v1/me/pedidos/{id}/comprobante` devuelve un pago rechazado a `por_confirmar`.
- Cada evento del pedido y del pago crea su notificación en `GET /api/v1/me/notificaciones`.

## 2 · Alcance

**Entra**

| Módulo | Qué |
|---|---|
| `pedidos` | Dominio del pedido (agregado `Pedido`, `CodigoPedido`, franja, cambios y detalle), creación, pedido activo e historial del mes del cliente |
| `pagos` | Reenvío de la captura de un pago rechazado (`POST /me/pedidos/{id}/comprobante`) y el registro del comprobante |
| `notificaciones` | Lista, marcar como leída y creación por eventos `pedido.creado`, `pago.confirmado`, `pago.rechazado` y `pedido.estado_cambiado` |

**No entra**

- `GET /pagos/datos` y `GET /config/entrega`: SPEC 07.
- `GET /menu/del-dia`, `GET /menu/platos/{id}` y `POST /menu/platos/{id}/porcion`: SPEC 12. Esta spec **reutiliza** su servicio de porción.
- Confirmar y rechazar pagos, captura firmada para el admin: SPEC 14. Aquí solo se definen los eventos que esa spec emite y las notificaciones que generan.
- Cambios de estado del equipo (cocina, entregas, repartidor): SPEC 15.
- Conexión real de la web: SPEC 19. Aquí solo se mapea.
- Validación de alérgenos: **ya no existe**. El catálogo no tiene ingredientes ni alérgenos; las alergias del perfil viajan al pedido como texto para la cocina.

## 3 · Modelo de datos

Usa las tablas de la SPEC 03 sin cambios:

| Tabla | Uso |
|---|---|
| `pedidos` | Fila del pedido con copias de franja, dirección, zona, local, plato, macros, precios, método de pago y estado del pago |
| `pedidos_componentes` | Una fila por parte de la porción (`menu`, `carbohidrato`, `bebida`, `ensalada`), `orden` 0–3 |
| `pedidos_historial_estados` | Primer registro `recibido` con `usuario_equipo_id = null` |
| `comprobantes_pago` | Una fila por captura subida (la de la creación y cada reenvío) |
| `notificaciones` | Notificaciones del cliente; `origen_evento_id` único para la idempotencia |
| `eventos_outbox`, `eventos_procesados` | Eventos `pedido.creado`, `pago.reenviado`, `pago.confirmado`, `pago.rechazado`, `pedido.estado_cambiado` |
| `archivos` | Lo escribe `RecepcionImagenes.recibir` (SPEC 02 §5.1) con propósito `comprobante_pago` |

Secuencia: `pedido_numero_seq` (empieza en 1024). Índices que usa esta spec (SPEC 03 §6):

| Índice | Consulta |
|---|---|
| `pedidos (clave_idempotencia)` único | Reintento de `POST /pedidos` |
| `pedidos (cliente_id, dia)` único | Un pedido por día y `GET /me/pedidos/activo` |
| `pedidos (cliente_id, dia DESC)` | `GET /me/pedidos?mes=` |
| `pedidos_componentes (pedido_id, orden)` | Componentes del `PedidoDto` |
| `pedidos_historial_estados (pedido_id, en)` | `historialEstados` del `PedidoDto` |
| `comprobantes_pago (pedido_id, subido_en DESC)` | Último comprobante (SPEC 14) |
| `notificaciones (cliente_id, creada_en DESC)` | `GET /me/notificaciones` |
| `notificaciones_no_leidas_idx` parcial | `noLeidas` |
| `notificaciones (origen_evento_id)` único | Manejadores idempotentes |

**Sin migración nueva.** Propiedad de las columnas de `pedidos`:

- El módulo `pedidos` escribe la fila completa al crearla, incluidas las columnas de pago iniciales (`metodo_pago_*`, `estado_pago = por_confirmar`, `origen_comprobante`, `comprobante_archivo_id`) y la primera fila de `comprobantes_pago`, porque el pedido nace con su comprobante en la misma transacción.
- Solo el módulo `pedidos` escribe `pedidos` y `comprobantes_pago`. Después de la creación, los cambios de pago (`estado_pago`, `motivo_rechazo`, `pago_resuelto_por_id`, `pago_resuelto_en`, `comprobante_archivo_id`, `origen_comprobante` y las filas nuevas de `comprobantes_pago`) los pide el módulo `pagos` por el puerto de comando `ComandosPedidos` (§7.2), dentro de su transacción. `pagos` publica los eventos `pago.*`.
- Solo el módulo `pedidos` cambia `estado`, `listo_en_cocina_*`, `repartidor_id`, `asignado_en`, `entregado_en` (SPEC 15).
- Toda escritura incrementa `version`.

## 4 · Dominio

### 4.1 `pedidos/domain`

**Agregado `Pedido`** (`entities/pedido.entity.ts`)

| Campo | Tipo |
|---|---|
| `id` | `string` (UUID v7) |
| `numero`, `codigo` | `number`, `CodigoPedido` |
| `claveIdempotencia` | `string` (UUID) |
| `clienteId` | `string` |
| `dia` | `DiaLima` |
| `estado` | `recibido \| en_cocina \| en_camino \| listo_para_recoger \| entregado` |
| `tipoEntrega` | `delivery \| recojo` |
| `franja` | `FranjaPedido` |
| `entrega` | `{ direccion, referencia, dptoPiso, lat, lng, zonaId, zonaNombre } \| null` (delivery) |
| `local` | `{ nombre, direccion, lat, lng } \| null` (recojo) |
| `plato` | `{ nombre, detalle, kcal, proteinaG, carbohidratosG, grasaG, cubiertos }` |
| `componentes` | `ComponentePedido[]` (1–4) |
| `alergias` | `string[]` (≤ 30, cada uno ≤ 60) |
| `nota` | `string \| null` (≤ 200) |
| `cambios` | `string[]` (≤ 6, cada uno ≤ 60) |
| `subtotal`, `costoEntrega`, `total` | `Centimos` |
| `metodoPago` | `{ id, nombre }` |
| `estadoPago` | `por_confirmar \| confirmado \| rechazado` |
| `origenComprobante` | `captura_pago \| foto_historial` |
| `comprobanteArchivoId` | `string` |
| `motivoRechazo` | `string \| null` |
| `listoEnCocinaEn`, `repartidorId`, `asignadoEn`, `entregadoEn` | se usan en la SPEC 15 |
| `version` | `number` |
| `creadoEn` | `Date` |
| `historial` | `{ estado, en, usuarioId }[]` |

`Pedido.crear(datos)` valida las invariantes y registra el evento `pedido.creado`:

- `total = subtotal + costoEntrega`.
- `tipoEntrega = delivery` exige `entrega` con `zonaId`; `recojo` exige `local` y deja `entrega = null`.
- 1 a 4 componentes, con exactamente uno de tipo `menu` y uno de tipo `carbohidrato`.
- `estado = recibido`, `estadoPago = por_confirmar`, `historial = [{ estado: "recibido", en: creadoEn, usuarioId: null }]`.

**Objetos de valor**

| Archivo | Regla |
|---|---|
| `value-objects/codigo-pedido.vo.ts` | `CodigoPedido.desdeNumero(n)` = `AM-${n}`. Patrón `^AM-\d{4,8}$` |
| `value-objects/franja-pedido.vo.ts` | `{ id, etiqueta, inicio, fin }`, con `inicio < fin` en `HH:mm` |
| `value-objects/componente-pedido.vo.ts` | `{ tipo, itemId, nombre, cantidad, unidad, kcal, proteinaG, carbohidratosG, grasaG, precioCentimos, orden }`, enteros ≥ 0; `unidad = ml` solo si `tipo = bebida` |

**Servicios puros** (`domain/services/`)

`etiqueta-franja.ts`: `etiquetaFranja(inicio, fin)` devuelve el texto que muestra el admin. Es la misma regla de `formatearRangoHoras` del admin: hora en 12 h sin sufijo, `h % 12 || 12`, minutos con dos dígitos y una raya `–` (U+2013) con un espacio a cada lado.

| Entrada | Salida |
|---|---|
| `12:00`, `12:30` | `12:00 – 12:30` |
| `12:30`, `13:00` | `12:30 – 1:00` |
| `13:30`, `14:00` | `1:30 – 2:00` |

La franja inmediata **no** se calcula en `pedidos`: la resuelve `ConsultaConfiguracion.franjaPorId("inmediata")` (SPEC 07 §7.4), con la misma regla que ve la web en `GET /config/entrega` (`inicio` = hora de Lima + mínimo y `fin` = hora de Lima + máximo, redondeadas hacia arriba a múltiplos de 5 minutos; `null` si `fin` pasa de `23:55`).

`descripcion-pedido.ts` (copia de `ambrosia-frontend/src/mock-server/reglas/descripcion-pedido.ts`):

- `describirPlato(componentes, cubiertos)`: los componentes que **no** son `menu`, como `"<nombre> <cantidad> <unidad>"`, más `"Con cubiertos"` o `"Sin cubiertos"`, unidos con `" · "`.
- `cambiosDelPedido(eleccion, carbohidratoBase, cubiertos)`, en este orden:
  1. Si hay carbohidrato base y el elegido es otro: `"<elegido> en vez de <base en minúsculas, locale es>"`.
  2. El nombre de la ensalada elegida, o `"Sin ensalada"`.
  3. El nombre de la bebida elegida, o `"Sin bebida"`.
  4. `"Sin cubiertos"` si `cubiertos = false`.

La zona tampoco se calcula en `pedidos`: `ConsultaConfiguracion.zonaActivaQueContiene(lat, lng)` (SPEC 07 §7.4) devuelve la primera zona activa por `orden` cuya caja contiene el punto, o `null`. `FueraDeZona` arma su texto con `ConsultaConfiguracion.distritosActivos()`, unidos con `", "` y `" y "` antes del último (igual que el mock `reglas/zonas-reparto.ts` y la SPEC 09).

**Errores** (`domain/errors/`)

| Clase | `codigo` | HTTP | Mensaje (textual del mock) |
|---|---|---|---|
| `SinPlanCalorico` | `CONFLICTO` | 409 | `Primero calcula tu plan calórico.` |
| `SinControlDeHoy` | `CONFLICTO` | 409 | `Primero haz tu Control Diario Calórico de hoy.` |
| `PedidosCerrados(telefono)` | `PEDIDOS_CERRADOS` | 422 | `Ya cerramos los pedidos de hoy. Tu almuerzo de mañana te espera desde temprano. Si necesitas ayuda, llámanos al ${telefono}.` |
| `PlatoFueraDelMenu` | `REGLA_NEGOCIO` | 422 | `Ese plato ya no está en el menú de hoy.` |
| `OpcionInvalida` | `REGLA_NEGOCIO` | 422 | `Esa opción no está disponible para este plato.` |
| `FranjaInvalida` | `REGLA_NEGOCIO` | 422 | `Elige un horario de entrega válido.` |
| `SinDireccion` | `REGLA_NEGOCIO` | 422 | `Agrega tu dirección de entrega.` |
| `FueraDeZona(distritos)` | `REGLA_NEGOCIO` | 422 | `Aún no llegamos a esa zona. Por ahora repartimos en ${distritos}; puedes elegir recojo en el local.` o, sin zonas activas, `Aún no llegamos a esa zona. Por ahora puedes elegir recojo en el local.` |
| `SinLocalRecojo` | `REGLA_NEGOCIO` | 422 | `Por ahora no hay un local de recojo disponible.` (nuevo) |
| `MetodoPagoInvalido` | `REGLA_NEGOCIO` | 422 | `Elige un método de pago disponible.` (nuevo; `campos.metodoPago`) |
| `ComprobanteInvalido` | `ARCHIVO_INVALIDO` | 422 | `Sube la captura de tu pago: una imagen PNG, JPG o WebP de hasta 5 MB.` (`campos.comprobante`) |
| `PedidoYaExiste` | `PEDIDO_YA_EXISTE` | 409 | `Ya tienes un pedido para hoy.` |
| `ClaveDeOtroCliente` | `CONFLICTO` | 409 | `Esa clave ya se usó en otro pedido.` (nuevo) |
| `SinPedidoActivo` | `NO_ENCONTRADO` | 404 | `No tienes un pedido en curso.` |

**Evento** `pedido.creado` (`events/pedido-creado.event.ts`): `agregado = "pedido"`, `datos = { pedidoId, clienteId, codigo, totalCentimos }`.

### 4.2 `pagos/domain`

| Pieza | Regla |
|---|---|
| `services/reenvio-comprobante.ts` | `puedeReenviar({ estado, estadoPago, dia }, hoy)`: `estado = recibido`, `estadoPago = rechazado` y `dia = hoy` |
| Error `PagoNoRechazado` | `CONFLICTO` 409 `Tu pago no necesita una nueva captura.` |
| Error `PedidoDeOtroDia` | `CONFLICTO` 409 `Solo puedes reenviar la captura del pedido de hoy.` |
| Error `PedidoNoEncontrado` | `NO_ENCONTRADO` 404 `El pedido no existe.` |
| Evento `pago.reenviado` | `datos = { pedidoId, clienteId, codigo }` |

Los eventos `pago.confirmado` (`datos = { pedidoId, clienteId, codigo }`) y `pago.rechazado` (`datos = { pedidoId, clienteId, codigo, motivo: string | null }`) los emite la SPEC 14. `motivo` es el texto que escribe el administrador sobre el pago (≤ 200, sin `<` ni `>`); no es un dato personal y por eso puede viajar en el evento.

### 4.3 `notificaciones/domain`

**Entidad `Notificacion`**: `{ id, clienteId, tipo: pedido | pago | menu | general, titulo (1–80), mensaje (1–240), pedidoId | null, origenEventoId | null, leida, creadaEn, leidaEn | null }`. `marcarLeida(ahora)` es idempotente: si ya está leída no cambia `leidaEn`.

**Textos** (`services/textos-notificacion.ts`). Los de estado son copia textual de `ambrosia-frontend/src/mock-server/reglas/notificaciones.ts`; los de pago son nuevos.

| Evento | `tipo` | `titulo` | `mensaje` |
|---|---|---|---|
| `pedido.creado` | `pedido` | `Recibimos tu pedido` | `Tu pedido ${codigo} está registrado. Te avisaremos cuando confirmemos tu pago.` |
| `pedido.estado_cambiado` → `en_cocina` | `pedido` | `Tu pedido está en cocina` | `Estamos preparando tu pedido ${codigo} a tu medida.` |
| `pedido.estado_cambiado` → `en_camino` | `pedido` | `Tu pedido va en camino` | `El repartidor ya salió con tu pedido ${codigo}.` |
| `pedido.estado_cambiado` → `listo_para_recoger` | `pedido` | `Tu pedido está listo` | `Puedes recoger tu pedido ${codigo} en el local.` |
| `pedido.estado_cambiado` → `entregado` | `pedido` | `Pedido entregado` | `Tu pedido ${codigo} fue entregado. ¡Buen provecho!` |
| `pago.confirmado` | `pago` | `Confirmamos tu pago` | `Tu pago del pedido ${codigo} está confirmado. Pronto empezaremos a prepararlo.` |
| `pago.rechazado` sin motivo | `pago` | `No pudimos confirmar tu pago` | `Revisa el pago de tu pedido ${codigo} y vuelve a subir la captura desde el seguimiento de tu pedido.` |
| `pago.rechazado` con motivo | `pago` | `No pudimos confirmar tu pago` | `Revisa el pago de tu pedido ${codigo}: ${motivo}. Vuelve a subir la captura desde el seguimiento de tu pedido.` |

- Si el mensaje con motivo pasa de 240 caracteres, el motivo se recorta y termina en `…` para que el total quede en 240.
- `pedido.estado_cambiado` → `recibido` no genera notificación (no ocurre).
- `pago.reenviado` no genera notificación al cliente: solo hace que el pago reaparezca en el admin.

**Constante** `MAXIMO_NOTIFICACIONES = 50` (retención por cliente).

## 5 · Casos de uso

### 5.1 `CrearPedidoUseCase` (`pedidos/application/use-cases/crear-pedido.use-case.ts`)

**Entrada**: `{ actor, datos: CrearPedidoDto, comprobante: { buffer: Buffer; nombreOriginal: string } | null, claveCabecera: string | null }`.

**Dependencias**: `REPOSITORIO_PEDIDOS`, `UNIDAD_DE_TRABAJO`, `OUTBOX`, `RELOJ`, `GENERADOR_ID`, `CONSULTA_CONFIGURACION`, `SERVICIO_PORCION`, `CONSULTA_CLIENTES`, `CONSULTA_NUTRICION`, `RECEPCION_IMAGENES` (SPEC 02 §5.1).

**Orden exacto de revisión.** El guard global ya resolvió 401 y 403 (solo rol `cliente`) y el CSRF. La validación del DTO (422 `VALIDACION`) ocurre en el controlador. Después:

| Paso | Revisión | Si falla |
|---|---|---|
| 0 | `claveCabecera` (si viene) = `datos.claveIdempotencia` | 422 `VALIDACION`, `campos.claveIdempotencia = "La clave de idempotencia no coincide."` |
| 1 | **Idempotencia**: `repositorio.buscarPorClave(clave)`. Si existe y `clienteId = actor.id`, devuelve ese `PedidoDto` con 200 y termina, aunque ya estén cerrados los pedidos o el día haya cambiado | Si existe y es de otro cliente: 409 `ClaveDeOtroCliente` |
| 2 | **Plan**: `consultaNutricion.obtenerPlan(actor.id)` no es `null` | 409 `SinPlanCalorico` |
| 3 | **Control de hoy**: `consultaNutricion.obtenerControlDeHoy(actor.id)` no es `null` (el día lo pone el `Reloj` de `nutricion`) | 409 `SinControlDeHoy` |
| 4 | **Horario**: `consultaConfiguracion.estadoPedidos()` → `abiertos` = `ignorar_horario` o `horaInicio ≤ hora de Lima < horaFin` (intervalo `[horaInicio, horaFin)`, igual que la SPEC 07 y la SPEC 12) | 422 `PedidosCerrados(telefonoAtencion)` |
| 5 | **Plato en el menú de hoy**: `servicioPorcion.calcular({ clienteId: actor.id, platoId, eleccion })` (SPEC 12 §5.1) devuelve `plato_fuera_del_menu` | 422 `PlatoFueraDelMenu` |
| 6 | **Opciones**: el mismo resultado devuelve `opcion_invalida` si el carbohidrato, la bebida o la ensalada no están activos en el menú de hoy con su tipo | 422 `OpcionInvalida` |
| 7 | **Franja**: `consultaConfiguracion.franjaPorId(franjaId)` no es `null` (franja activa, o `inmediata` con `inmediata_activa`, `fin > inicio` y `fin ≤ 23:55`) | 422 `FranjaInvalida` |
| 8 | **Entrega**: delivery exige `consultaClientes.direccionDeEntrega(actor.id)`; recojo usa `consultaConfiguracion.localRecojo()`, que siempre existe por la regla de la SPEC 07 §4.2 (`SinLocalRecojo` queda como defensa) | 422 `SinDireccion` o `SinLocalRecojo` |
| 9 | **Zona**: `consultaConfiguracion.zonaActivaQueContiene(direccion.lat, direccion.lng)` no es `null` | 422 `FueraDeZona` |
| 10 | **Método de pago**: `consultaConfiguracion.metodoPagoActivoPorId(datos.metodoPago)` no es `null` | 422 `MetodoPagoInvalido` |
| 11 | **Comprobante**: existe la parte `comprobante` y `recepcionImagenes.recibir({ datos: buffer, proposito: "comprobante_pago", subidoPor: actor.id })` la acepta por firma y tamaño | 422 `ComprobanteInvalido` |
| 12 | **Un pedido por día**: `repositorio.existeDelDia(actor.id, hoy)` | 409 `PedidoYaExiste` |
| 13 | **Transacción** (§5.1.2). Si choca el único `(cliente_id, dia)` → 409 `PedidoYaExiste`. Si choca el único `clave_idempotencia` → se relee y se aplica el paso 1 | — |

Diferencias con el mock (`ambrosia-frontend/src/mock-server/handlers/pedidos.ts`), a propósito:

- El mock valida el DTO antes de la idempotencia y de la sesión. El backend sigue el orden de `CEREBRO.md` §5 (401 → 403 → 422 → reglas), así que la sesión va primero. La idempotencia sigue siendo la primera regla.
- Ya no hay `PlatoNoDisponible` por alérgenos.
- El mock no conoce el método de pago (era un enum). Ahora se valida contra los métodos activos.
- El mock valida la forma del comprobante con `REGLA_NEGOCIO`. El backend valida la firma real del archivo con `ARCHIVO_INVALIDO` y el mismo mensaje.

#### 5.1.1 Cálculo en el servidor (antes de la transacción)

1. **Metas del almuerzo**: las lee `ServicioPorcion` con `ConsultaNutricion.metasDelAlmuerzo` (`{ kcal: almuerzoHoyKcal, proteinaG, carbohidratosG, grasaG }` de `reparto[almuerzo]` del control de hoy). Si no hay control devuelve `sin_control_de_hoy` → 409 `SinControlDeHoy` (no debería pasar después del paso 3).
2. **Porción**: el resultado del paso 5, `servicioPorcion.calcular(...)` (SPEC 12 §5.1):
   - `porcionFija` del ítem manda: esa cantidad y `precioCentimos` es el precio de la porción.
   - La bebida usa `configuracion.porcion_bebida_ml` (250) y su precio es por 100 ml.
   - Plato y carbohidrato con las fórmulas de `ambrosia-frontend/src/mock-server/calculos/porcion.ts`: plato 80–600 g, carbohidrato 0–500 g, redondeo a 5 g y precio redondeado a 10 céntimos.
   - Devuelve `PorcionCalculada`: `{ platoNombre, carbohidratoBase: { id, nombre }, componentes[], kcal, proteinaG, carbohidratosG, grasaG, precioCentimos }`. Cada componente trae `tipo`, `itemId`, `nombre`, `cantidad`, `unidad`, `kcal`, `proteinaG`, `carbohidratosG` y `grasaG` enteros (redondeados por parte) y `precioCentimos`, porque `pedidos_componentes` los guarda. El tipo `menu` se guarda como `menu` y la SPEC 15 lo muestra como `plato` en el admin.
3. **Franja**: la `FranjaVigente` del paso 7 (`{ id, etiqueta, inicio, fin }`). Para la inmediata, `inicio` y `fin` quedan fijados al crear el pedido.
4. **Entrega**: delivery copia `direccion`, `referencia` (vacía → `null`), `dptoPiso`, `lat`, `lng` de `direccionDeEntrega` y `zonaId`, `zonaNombre` y `costoCentimos` de la zona calculada en el paso 9 (no la `zona_id` guardada). Recojo copia `localRecojo()` (`nombre`, `direccion`, `lat`, `lng`) y `costoEntrega = 0`.
5. **Detalle**: `describirPlato(componentes, cubiertos)`.
6. **Cambios**: `cambiosDelPedido(eleccion, carbohidratoBase, cubiertos)`.
7. **Alergias**: copia de `consultaClientes.datosParaPedido(actor.id).alergias` (texto para cocina).
8. **Nota**: `datos.plato.notaCocina.trim()`; si queda vacía, `null`. La nota precargada con el "no me gusta" la escribe la web, no el servidor.
9. **Dinero**: `subtotal = porcion.precioCentimos`, `costoEntrega` del paso 4 y `total = subtotal + costoEntrega`.
10. **Método de pago**: `{ id, nombre }` de `metodoPagoActivoPorId` (paso 10).

#### 5.1.2 Transacción (`UnidadDeTrabajo`)

1. `numero = SELECT nextval('pedido_numero_seq')`; `codigo = AM-<numero>`.
2. `Pedido.crear(...)` con `id = generadorId.siguiente()` y `creadoEn = reloj.ahora()`.
3. `INSERT pedidos` (todas las columnas, `version = 0`, `comprobante_archivo_id = archivoId`).
4. `INSERT pedidos_componentes` con `createMany` (orden: plato 0, carbohidrato 1, bebida 2, ensalada 3, saltando los que no hay; el `orden` es correlativo).
5. `INSERT pedidos_historial_estados` (`recibido`, `en = creadoEn`, `usuario_equipo_id = null`).
6. `INSERT comprobantes_pago` (`archivo_id`, `origen = datos.comprobante.origen`, `subido_en = creadoEn`).
7. `outbox.agregar([pedido.creado])`.

**Salida**: `{ pedido: PedidoDto, creado: boolean }` → 201 si `creado`, 200 si vino del paso 1.

El archivo se guarda en el paso 11, fuera de la transacción. Si después la transacción falla (`PEDIDO_YA_EXISTE` u otro error), el archivo queda sin referencia y el trabajo `limpieza.diaria` de la SPEC 02 lo borra.

### 5.2 Resto de casos de uso

| Caso de uso | Entrada | Pasos | Eventos | Errores |
|---|---|---|---|---|
| `ObtenerPedidoActivoUseCase` (`pedidos`) | `actor` | `repositorio.obtenerDelDia(actor.id, reloj.hoyLima())` con componentes e historial. Devuelve el pedido de hoy en **cualquier** estado, también `entregado` | — | 404 `SinPedidoActivo` |
| `ListarPedidosDelMesUseCase` (`pedidos`) | `actor`, `mes` (`YYYY-MM`) | Rango `[mes-01, primer día del mes siguiente)`; `select` sin componentes ni historial; orden `dia DESC, creado_en DESC`; `take 62` | — | 422 `VALIDACION` (`campos.mes`) |
| `ReenviarComprobanteUseCase` (`pagos`) | `actor`, `pedidoId`, `origen`, `comprobante` | 0) Lectura previa sin imagen: `consultaPagosDePedidos.paraResolver(pedidoId)`. Si no existe o es de otro cliente → 404 `PedidoNoEncontrado`. Si `estadoPago ≠ rechazado` → 409 `PagoNoRechazado`. Así un reintento después de un reenvío correcto (doble toque, red lenta) no sube otra imagen y recibe un 409 que la web trata como «ya enviado» y relee el pedido. 1) `RecepcionImagenes.recibir` → 422 `ComprobanteInvalido`. 2) Transacción: `comandosPedidos.registrarComprobante({ pedidoId, clienteId: actor.id, archivoId, origen }, tx)`; `no_encontrado` (no existe o es de otro cliente) → 404 `PedidoNoEncontrado`; `de_otro_dia` → 409 `PedidoDeOtroDia`; `pago_no_rechazado` → 409 `PagoNoRechazado`. Con éxito, `outbox.agregar([pago.reenviado], tx)`. 3) Devuelve el `PedidoDto` que da el puerto. Si la transacción falla, la imagen queda sin referencia y la borra `limpieza.diaria` | `pago.reenviado` | 404, 409, 422 |
| `ListarNotificacionesUseCase` (`notificaciones`) | `actor` | En paralelo (`Promise.all`): las 50 más recientes (`creada_en DESC, id DESC`) y `COUNT(*) WHERE leida = false` | — | — |
| `MarcarNotificacionLeidaUseCase` (`notificaciones`) | `actor`, `id` | Busca por `id` y `cliente_id = actor.id`; `marcarLeida(reloj.ahora())`; `UPDATE` solo si cambió | — | 404 `No encontramos esa notificación.` |
| `CrearNotificacionDeEventoUseCase` (`notificaciones`) | evento de la cola | 1) Se registra con `manejadorIdempotente("notificaciones.crear", …)` (SPEC 02 §6.2), que ya descarta el evento repetido; el caso de uso no toca `eventos_procesados`. 2) Arma el texto (§4.3). 3) `INSERT notificaciones` con `origen_evento_id = evento.id` y `ON CONFLICT (origen_evento_id) DO NOTHING`. 4) Retención (§7.4). Todo en una transacción | — | Reintento de pg-boss si falla |

Los manejadores de `notificaciones` se suscriben con `ColaEventos.suscribir` (SPEC 02 §6.2) a `pedido.creado`, `pago.confirmado`, `pago.rechazado` y `pedido.estado_cambiado`. Las notificaciones nunca se crean dentro de la transacción del pedido: llegan por el outbox en ≤ 2 s más el tiempo de la cola.

## 6 · Endpoints

| Método | Ruta | Roles | Entrada | Salida |
|---|---|---|---|---|
| `POST` | `/api/v1/pedidos` | `cliente` | `multipart/form-data`: `datos` (JSON de `CrearPedidoDto`) + `comprobante` (imagen); cabecera opcional `Idempotency-Key` | `201 PedidoDto` (nuevo) · `200 PedidoDto` (repetido) |
| `GET` | `/api/v1/me/pedidos/activo` | `cliente` | — | `200 PedidoDto` · 404 |
| `GET` | `/api/v1/me/pedidos` | `cliente` | `?mes=YYYY-MM` | `200 PedidosDelMesDto` |
| `POST` | `/api/v1/me/pedidos/{id}/comprobante` | `cliente` | `multipart/form-data`: `origen` (texto, opcional, por defecto `captura_pago`) + `comprobante` (imagen) | `200 PedidoDto` |
| `GET` | `/api/v1/me/notificaciones` | `cliente` | — | `200 ListaNotificacionesDto` |
| `POST` | `/api/v1/me/notificaciones/{id}/leida` | `cliente` | — | `200 NotificacionDto` |

Todas las rutas exigen sesión (`__Host-at`). Los `POST` exigen `X-CSRF-Token` igual a la cookie `csrf_token`. Respuestas con `Cache-Control: no-store`.

### 6.1 `POST /pedidos` (multipart)

**Partes**

| Parte | Tipo | Regla |
|---|---|---|
| `datos` | campo de texto | JSON de `CrearPedidoDto`, ≤ 16 KB. Obligatorio |
| `comprobante` | archivo | PNG, JPEG o WebP por firma (`file-type`), ≤ 5 MB (`ARCHIVOS_MAX_MB`). Obligatorio |

- Las partes pueden llegar en cualquier orden. El controlador las recorre con `request.parts()` y guarda el archivo con `toBuffer()` (corta en 5 MB).
- Una parte desconocida, un segundo archivo o `datos` repetido → 422 `VALIDACION` (`campos._raiz = "Envía solo los datos del pedido y una captura."`).
- `Idempotency-Key` (opcional) debe ser igual a `datos.claveIdempotencia`. La web la envía en cada intento para que el reintento de red sea seguro.

**`CrearPedidoDto`** (copia de `ambrosia-frontend/src/api/pedidos.contrato.ts`; único cambio: `metodoPago`)

```ts
type CrearPedidoDto = {
  claveIdempotencia: string;
  plato: {
    platoId: string;
    carbohidrato: string;
    bebida: string | null;
    ensalada: string | null;
    cubiertos: boolean;
    notaCocina: string;
  };
  entrega: {
    tipo: "delivery" | "recojo";
    franjaId: string;
  };
  metodoPago: string;
  comprobante: {
    origen: "captura_pago" | "foto_historial";
    nombre: string;
    tipo: "image/png" | "image/jpeg" | "image/webp";
    tamanoBytes: number;
  };
};
```

| Campo | Regla (class-validator) | Mensaje de `campos` |
|---|---|---|
| `claveIdempotencia` | `@IsUUID()` | `Clave de idempotencia inválida.` |
| `plato.platoId`, `plato.carbohidrato` | `@Matches(/^[a-z0-9-]{1,64}$/)` | `Elige una opción válida.` |
| `plato.bebida`, `plato.ensalada` | `null` o `@Matches(/^[a-z0-9-]{1,64}$/)` | `Elige una opción válida.` |
| `plato.cubiertos` | `@IsBoolean()` | `Indica si quieres cubiertos.` |
| `plato.notaCocina` | `@IsString() @MaxLength(200)`, sin caracteres de control ni `<` `>` | `Máximo 200 caracteres.` / `Usa solo texto.` |
| `entrega.tipo` | `@IsIn(["delivery","recojo"])` | `Elige delivery o recojo.` |
| `entrega.franjaId` | `@Matches(/^[a-z0-9:-]{1,40}$/)` | `Elige un horario de entrega válido.` |
| `metodoPago` | `@Matches(/^[a-z0-9:-]{1,40}$/)` (ids de configuración, SPEC 07) | `Elige un método de pago disponible.` |
| `comprobante.origen` | `@IsIn(["captura_pago","foto_historial"])` | `Origen inválido.` |
| `comprobante.nombre` | 1–120, sin `<`, `>`, `/`, `\` ni caracteres de control | `Nombre de archivo inválido.` |
| `comprobante.tipo` | `@IsIn(["image/png","image/jpeg","image/webp"])` | `Sube una imagen PNG, JPG o WebP.` |
| `comprobante.tamanoBytes` | entero 1–5 242 880 | `La imagen pesa más de 5 MB.` |

- `comprobante.nombre`, `tipo` y `tamanoBytes` son informativos. El servidor decide con el archivo real (firma y bytes). Si no coinciden con lo declarado, solo se registra un `warn` sin datos personales.
- `comprobante.origen` sí se usa (`pedidos.origen_comprobante` y `comprobantes_pago.origen`).

**`PedidoDto`** (respuesta; cambios marcados)

```ts
type PedidoDto = {
  id: string;
  codigo: string;
  dia: string;
  estado: "recibido" | "en_cocina" | "en_camino" | "listo_para_recoger" | "entregado";
  tipoEntrega: "delivery" | "recojo";
  franja: { id: string; inicio: string; fin: string };
  direccion: {
    direccion: string;
    referencia: string;
    dptoPiso?: string;
    lat: number;
    lng: number;
    zonaId: string;
  } | null;
  local: { nombre: string; direccion: string; lat: number; lng: number } | null;
  plato: {
    nombre: string;
    kcal: number;
    macros: { proteinaG: number; carbohidratosG: number; grasaG: number };
    detalle: string;
    componentes: {
      tipo: "menu" | "carbohidrato" | "bebida" | "ensalada";
      itemId: string;
      nombre: string;
      cantidad: number;
      unidad: "g" | "ml";
      kcal: number;
      precioCentimos: number;
    }[];
    cubiertos: boolean;
  };
  alergias: string[];
  nota: string | null;
  cambios: string[];
  subtotalCentimos: number;
  costoEntregaCentimos: number;
  totalCentimos: number;
  metodoPago: { id: string; nombre: string };
  estadoPago: "por_confirmar" | "confirmado" | "rechazado";
  motivoRechazo: string | null;
  origenComprobante: "captura_pago" | "foto_historial";
  creadoEn: string;
  historialEstados: { estado: string; en: string }[];
};
```

| Campo | Límites | Origen |
|---|---|---|
| `id` | `^[a-z0-9-]{1,64}$` | `pedidos.id` |
| `codigo` | `^AM-\d{4,8}$` | `pedidos.codigo` |
| `dia` | `YYYY-MM-DD` (Lima) | `pedidos.dia` |
| `franja` | `id` `^[a-z0-9:-]{1,40}$`, `inicio < fin` en `HH:mm` | `franja_id`, `franja_inicio`, `franja_fin` |
| `direccion` | `direccion` 5–120, `referencia` ≤ 120 (vacía si `null`), `dptoPiso` ≤ 40 (se omite si `null`), `lat` −90..90, `lng` −180..180 | columnas de entrega; `null` si recojo |
| `local` | `nombre` 1–80, `direccion` 1–160 | `local_*`; `null` si delivery |
| `plato.nombre` | 1–80 | `plato_nombre` |
| `plato.kcal` | 0–10 000 | `kcal` |
| `plato.macros.*` | enteros 0–1000 | `proteina_g`, `carbohidratos_g`, `grasa_g` |
| `plato.detalle` | 1–200 | `plato_detalle` |
| `plato.componentes` | 1–4, orden por `orden`; `cantidad` 0–5000; `kcal` 0–5000 | `pedidos_componentes` |
| `alergias` | ≤ 30, cada una 1–60 | `alergias` |
| `nota` | 1–200 o `null` | `nota` |
| `cambios` | ≤ 6, cada uno 1–60 | `cambios` |
| `*Centimos` | enteros ≥ 0 | columnas de dinero |
| `metodoPago` | **nuevo objeto** `{ id, nombre }` | `metodo_pago_id`, `metodo_pago_nombre` |
| `motivoRechazo` | **nuevo**, ≤ 200 o `null` | `motivo_rechazo` |
| `historialEstados` | 1–5, orden por `en`; sin `usuarioId` | `pedidos_historial_estados` |

**Errores de `POST /pedidos`**

| HTTP | `codigo` | Cuándo |
|---|---|---|
| 401 | `NO_AUTENTICADO` / `TOKEN_VENCIDO` | Sin sesión o access vencido |
| 403 | `SIN_PERMISO` | Sesión del equipo |
| 403 | `CSRF_INVALIDO` | Falta o no coincide `X-CSRF-Token`, u `Origin` no permitido |
| 422 | `VALIDACION` | `datos` falta, no es JSON o no cumple el DTO; partes de más; `Idempotency-Key` distinta |
| 409 | `CONFLICTO` | Clave usada por otro cliente; sin plan; sin control de hoy |
| 422 | `PEDIDOS_CERRADOS` | Fuera del horario |
| 422 | `REGLA_NEGOCIO` | Plato fuera del menú, opción inválida, franja inválida, sin dirección, fuera de zona, sin local, método inactivo |
| 422 | `ARCHIVO_INVALIDO` | Falta el archivo, firma no permitida o > 5 MB |
| 409 | `PEDIDO_YA_EXISTE` | Ya hay un pedido para hoy con otra clave |
| 429 | `DEMASIADOS_INTENTOS` | Más de 10 por minuto por cliente |

### 6.2 `GET /me/pedidos/activo`

`200 PedidoDto` del día de hoy en Lima. Errores: 401, 403 (`SIN_PERMISO` para el equipo) y 404 `NO_ENCONTRADO` `No tienes un pedido en curso.`.

### 6.3 `GET /me/pedidos?mes=YYYY-MM`

```ts
type PedidosDelMesDto = {
  mes: string;
  pedidos: {
    id: string;
    codigo: string;
    dia: string;
    nombrePlato: string;
    cambios: string[];
    totalCentimos: number;
    tipoEntrega: "delivery" | "recojo";
    kcal: number;
  }[];
};
```

- `mes` cumple `^\d{4}-(0[1-9]|1[0-2])$`. `pedidos` tiene como máximo 62 elementos, del más reciente al más antiguo (`dia DESC`, luego `creadoEn DESC`).
- Incluye el pedido de hoy si es del mes, igual que el mock.

| HTTP | `codigo` | Cuándo |
|---|---|---|
| 401 / 403 | — | Como arriba |
| 422 | `VALIDACION` | `mes` falta o no cumple el patrón (`campos.mes = "Usa el formato AAAA-MM."`) |

### 6.4 `POST /me/pedidos/{id}/comprobante` (nuevo)

| Parte | Regla |
|---|---|
| `origen` | `captura_pago` o `foto_historial`; opcional (por defecto `captura_pago`) |
| `comprobante` | Igual que en `POST /pedidos` |

| HTTP | `codigo` | Mensaje |
|---|---|---|
| 401 / 403 | — | Como arriba |
| 422 | `VALIDACION` | `id` no cumple `^[a-z0-9-]{1,64}$` u `origen` inválido |
| 404 | `NO_ENCONTRADO` | `El pedido no existe.` (inexistente o de otro cliente) |
| 409 | `CONFLICTO` | `Solo puedes reenviar la captura del pedido de hoy.` |
| 409 | `CONFLICTO` | `Tu pago no necesita una nueva captura.` |
| 422 | `ARCHIVO_INVALIDO` | `Sube la captura de tu pago: una imagen PNG, JPG o WebP de hasta 5 MB.` |
| 429 | `DEMASIADOS_INTENTOS` | Más de 10 por minuto por cliente |

El reenvío se permite después de la hora límite: el pedido ya existe.

### 6.5 Notificaciones

```ts
type NotificacionDto = {
  id: string;
  tipo: "pedido" | "pago" | "menu" | "general";
  titulo: string;
  mensaje: string;
  creadaEn: string;
  leida: boolean;
};
type ListaNotificacionesDto = {
  notificaciones: NotificacionDto[];
  noLeidas: number;
};
```

- `titulo` 1–80, `mensaje` 1–240, `creadaEn` ISO con zona.
- `notificaciones` ≤ 50, de la más reciente a la más antigua. `noLeidas` 0–50.

| Endpoint | HTTP | `codigo` | Cuándo |
|---|---|---|---|
| `GET /me/notificaciones` | 401 / 403 | — | Sin sesión o sesión del equipo |
| `POST /me/notificaciones/{id}/leida` | 422 | `VALIDACION` | `id` inválido |
| | 404 | `NO_ENCONTRADO` | `No encontramos esa notificación.` (inexistente o ajena) |

Marcar como leída una notificación ya leída responde 200 con el mismo cuerpo.

## 7 · Infraestructura

### 7.1 Puertos públicos de otros módulos que se usan

Los nombres y las firmas completas están en la SPEC 02 §5.1. Aquí se usan:

| Puerto (símbolo) | Módulo | Métodos usados |
|---|---|---|
| `ConsultaConfiguracion` (`CONSULTA_CONFIGURACION`) | `configuracion` (07) | `estadoPedidos() → { horaInicio, horaLimite, abiertos, telefonoAtencion }` (misma regla que `pedidosAbiertos` de `GET /config/entrega`); `franjaPorId(id) → FranjaVigente \| null`; `zonaActivaQueContiene(lat, lng) → ZonaVigente \| null`; `distritosActivos() → string[]`; `localRecojo() → { id, nombre, direccion, lat, lng }`; `metodoPagoActivoPorId(id) → { id, nombre, tipo } \| null`. Todos con la caché `config:` de la SPEC 07 |
| `ServicioPorcion` (`SERVICIO_PORCION`) | `catalogo` (12) | `calcular({ clienteId, platoId, eleccion, tx? }) → Resultado<PorcionCalculada, "plato_fuera_del_menu" \| "opcion_invalida" \| "sin_control_de_hoy">` |
| `ConsultaClientes` (`CONSULTA_CLIENTES`) | `clientes` (09) | `datosParaPedido(clienteId) → { alergias, … } \| null`; `direccionDeEntrega(clienteId) → { direccion, referencia, dptoPiso, lat, lng, zonaId } \| null` |
| `ConsultaNutricion` (`CONSULTA_NUTRICION`) | `nutricion` (10) | `obtenerPlan(clienteId) → PlanCaloricoDto \| null`; `obtenerControlDeHoy(clienteId) → ControlDiarioDto \| null` |
| `RecepcionImagenes` (`RECEPCION_IMAGENES`) | `archivos` (02) | `recibir({ datos, proposito: "comprobante_pago", subidoPor }) → { archivoId, clave }` o `ArchivoInvalido` |

### 7.2 Repositorios

**`PrismaPedidosRepository`** (`pedidos/infrastructure/persistence/prisma-pedidos.repository.ts`), implementa `RepositorioPedidos`:

| Método | Consulta |
|---|---|
| `buscarPorClave(clave, tx?)` | `findUnique({ where: { claveIdempotencia }, select: SELECT_PEDIDO_CLIENTE })` |
| `existeDelDia(clienteId, dia)` | `findUnique({ where: { clienteId_dia }, select: { id: true } })` |
| `obtenerDelDia(clienteId, dia)` | `findUnique({ where: { clienteId_dia }, select: SELECT_PEDIDO_CLIENTE })` |
| `listarDelMes(clienteId, desde, hasta)` | `findMany({ where: { clienteId, dia: { gte: desde, lt: hasta } }, orderBy: [{ dia: "desc" }, { creadoEn: "desc" }], take: 62, select: SELECT_RESUMEN })` |
| `siguienteNumero(tx)` | `` $queryRaw`SELECT nextval('pedido_numero_seq') AS n` `` |
| `crear(pedido, tx)` | `pedido.create({ data: {..., componentes: { createMany }, historial: { create }, comprobantes: { create } } })` |

```ts
const SELECT_PEDIDO_CLIENTE = {
  id: true, codigo: true, dia: true, estado: true, tipoEntrega: true,
  franjaId: true, franjaInicio: true, franjaFin: true,
  direccion: true, referencia: true, dptoPiso: true, lat: true, lng: true, zonaId: true,
  localNombre: true, localDireccion: true, localLat: true, localLng: true,
  platoNombre: true, platoDetalle: true, kcal: true, proteinaG: true, carbohidratosG: true, grasaG: true,
  cubiertos: true, alergias: true, nota: true, cambios: true,
  subtotalCentimos: true, costoEntregaCentimos: true, totalCentimos: true,
  metodoPagoId: true, metodoPagoNombre: true, estadoPago: true, motivoRechazo: true,
  origenComprobante: true, creadoEn: true, clienteId: true,
  componentes: {
    orderBy: { orden: "asc" },
    select: { tipo: true, itemId: true, nombre: true, cantidad: true, unidad: true, kcal: true, precioCentimos: true },
  },
  historial: { orderBy: { en: "asc" }, select: { estado: true, en: true } },
} as const;

const SELECT_RESUMEN = {
  id: true, codigo: true, dia: true, platoNombre: true, cambios: true,
  totalCentimos: true, tipoEntrega: true, kcal: true, creadoEn: true,
} as const;
```

Con `relationJoins`, cada lectura del pedido completo es **una sola consulta** con `JOIN` (SPEC 03 §8).

Errores de Prisma en `crear`: `P2002` sobre `pedidos_cliente_id_dia_key` → `PedidoYaExiste`; sobre `pedidos_clave_idempotencia_key` → el caso de uso relee por clave.

**`ComandosPedidos`** (`pedidos/application/public/comandos-pedidos.ts`, símbolo `COMANDOS_PEDIDOS`, puerto de comando de la SPEC 02 §5.1). Lo implementa `PrismaComandosPedidos` en `pedidos/infrastructure/persistence/`. `pagos` no tiene repositorio propio sobre `pedidos`.

```ts
export interface PagoResuelto {
  pedidoId: string;
  clienteId: string;
  codigo: string;
  pedido: PedidoDto;
}

export interface ComandosPedidos {
  resolverPago(
    entrada: { pedidoId: string; resultado: "confirmado" | "rechazado"; motivo?: string | null; actorId: string },
    tx: ContextoTransaccion,
  ): Promise<Resultado<PagoResuelto, "ya_resuelto" | "no_encontrado">>;
  registrarComprobante(
    entrada: { pedidoId: string; clienteId: string; archivoId: string; origen: "captura_pago" | "foto_historial" },
    tx: ContextoTransaccion,
  ): Promise<Resultado<PagoResuelto, "no_encontrado" | "de_otro_dia" | "pago_no_rechazado">>;
}
```

- `registrarComprobante` (lo usa `ReenviarComprobanteUseCase`, §5.2):
  1. Lee `{ id, codigo, clienteId, dia, estado, estadoPago }` por `id`; no existe o `clienteId` distinto → `no_encontrado`; `dia ≠ reloj.hoyLima()` → `de_otro_dia`; `estado ≠ recibido` o `estadoPago ≠ rechazado` → `pago_no_rechazado`.
  2. `UPDATE pedidos SET estado_pago='por_confirmar', motivo_rechazo=NULL, pago_resuelto_por_id=NULL, pago_resuelto_en=NULL, comprobante_archivo_id=$archivo, origen_comprobante=$origen, version=version+1 WHERE id=$id AND cliente_id=$cliente AND estado='recibido' AND estado_pago='rechazado'`; 0 filas → `pago_no_rechazado`.
  3. `INSERT comprobantes_pago` (`archivo_id`, `origen`, `subido_en = ahora`).
  4. Devuelve el `PedidoDto` releído con `SELECT_PEDIDO_CLIENTE`.
- `resolverPago` (lo usa la SPEC 14): `UPDATE` condicional con bloqueo optimista (`WHERE estado = 'recibido' AND estado_pago = 'por_confirmar'`, `version = version + 1`). Si el pedido no existe → `no_encontrado`; 0 filas → `ya_resuelto`. El SQL está en la SPEC 14 §7.2; se implementa en este puerto.
- Ninguno de los dos publica eventos ni escribe auditoría: lo hace `pagos` en la misma `tx`.

**`PrismaNotificacionesRepository`** (`notificaciones/infrastructure/persistence/prisma-notificaciones.repository.ts`):

| Método | Consulta |
|---|---|
| `listar(clienteId)` | `findMany({ where: { clienteId }, orderBy: [{ creadaEn: "desc" }, { id: "desc" }], take: 50, select: { id, tipo, titulo, mensaje, creadaEn, leida } })` |
| `contarNoLeidas(clienteId)` | `count({ where: { clienteId, leida: false } })` (índice parcial) |
| `obtener(id, clienteId)` | `findFirst({ where: { id, clienteId } })` |
| `marcarLeida(id, leidaEn)` | `update({ where: { id }, data: { leida: true, leidaEn } })` |
| `crearDesdeEvento(n, tx)` | `` $executeRaw`INSERT ... ON CONFLICT (origen_evento_id) DO NOTHING` `` |
| `recortar(clienteId, tx)` | Ver §7.4 |

### 7.3 Controladores y presentadores

| Archivo | Rutas |
|---|---|
| `pedidos/infrastructure/http/pedidos-cliente.controller.ts` | `POST /pedidos`, `GET /me/pedidos/activo`, `GET /me/pedidos` |
| `pedidos/infrastructure/http/multipart/leer-pedido-multipart.ts` | Lee `datos` + `comprobante`, valida con `plainToInstance` + `validate` (los errores pasan al filtro como 422 con `campos` en notación de puntos) |
| `pedidos/infrastructure/http/pedido-cliente.presenter.ts` | Fila → `PedidoDto` (`Decimal` → `number`; `dia` → `YYYY-MM-DD`; `referencia null` → `""`; `dptoPiso null` → se omite) |
| `pagos/infrastructure/http/comprobante-cliente.controller.ts` | `POST /me/pedidos/{id}/comprobante` |
| `notificaciones/infrastructure/http/notificaciones.controller.ts` | `GET /me/notificaciones`, `POST /me/notificaciones/{id}/leida` |
| `notificaciones/infrastructure/jobs/notificaciones-eventos.consumer.ts` | Suscripciones a los 4 tipos de evento |

Decoradores: `@Roles("cliente")` en los tres controladores. `@Throttle({ default: { limit: 10, ttl: 60_000 } })` en `POST /pedidos` y `POST /me/pedidos/{id}/comprobante`, con la clave del throttler = id del cliente.

### 7.4 Retención de notificaciones

Después de cada inserción, en la misma transacción:

```sql
DELETE FROM notificaciones
WHERE cliente_id = ${clienteId}
  AND id NOT IN (
    SELECT id FROM notificaciones
    WHERE cliente_id = ${clienteId}
    ORDER BY creada_en DESC, id DESC
    LIMIT 50
  );
```

### 7.5 Módulos Nest

- `PedidosModule`: importa los módulos que exportan `CONSULTA_CONFIGURACION`, `SERVICIO_PORCION`, `CONSULTA_CLIENTES`, `CONSULTA_NUTRICION` y `RECEPCION_IMAGENES`. Registra los casos de uso con `useFactory`.
- `PedidosModule` exporta además `COMANDOS_PEDIDOS` y `CONSULTA_PAGOS_DE_PEDIDOS`. Esta spec crea el puerto `ConsultaPagosDePedidos` solo con `paraResolver(pedidoId)` (`select { id, codigo, clienteId, estado, estadoPago, comprobanteArchivoId }`), que usa el paso 0 de `ReenviarComprobanteUseCase`. La SPEC 14 §7.2 le agrega los demás métodos.
- `CONSULTA_PEDIDOS_DE_CLIENTE` no lo exporta `PedidosModule`, sino `PedidosLecturaModule` (SPEC 16 §7.4), porque `ClientesModule` lo necesita y `PedidosModule` importa `ClientesModule`.
- `PagosModule`: importa `ArchivosModule` (por `RECEPCION_IMAGENES`) y `PedidosModule` (por `COMANDOS_PEDIDOS` y `CONSULTA_PAGOS_DE_PEDIDOS`).
- `NotificacionesModule`: registra el consumidor en `onModuleInit`.
- Supresión de cuenta (SPEC 09 §5.1). Consumidores de `clientes.cliente_suprimido`, cada uno con `manejadorIdempotente`:
  - `notificaciones.suprimir_cliente`: borra las `notificaciones` del cliente.
  - `pedidos.suprimir_cliente`: `UPDATE pedidos SET direccion = CASE WHEN tipo_entrega = 'delivery' THEN '[suprimida]' ELSE NULL END, referencia = NULL, dpto_piso = NULL, lat = NULL, lng = NULL, nota = NULL, alergias = '{}', version = version + 1 WHERE cliente_id = $1`. Los pedidos y sus totales se conservan.
  - `direccion` queda en `'[suprimida]'` en los delivery porque el `CHECK pedidos_entrega` de la SPEC 03 la exige. `zona_id` se conserva.
  - Prueba de integración: después del evento, los pedidos de Carlos no tienen dirección, nota ni alergias, y `GET /admin/pedidos/{id}` muestra "Cliente eliminado".

### 7.6 Caché

No se cachea nada del pedido (es por cliente y cambia de estado). La configuración ya viene cacheada por la SPEC 07 (`config:`, 300 s). El menú y la porción los resuelve la SPEC 12 con su caché `menu:<dia>`.

### 7.7 Seguimiento sin SSE en v1

La web consulta `GET /me/pedidos/activo` cada 15 s mientras el pedido no está entregado (`use-pedido-activo.ts`). Se mantiene así en v1:

- Cada sondeo es una lectura por índice único `(cliente_id, dia)` con un solo `JOIN`. Con 500 clientes activos son unas 33 peticiones por segundo de < 5 ms.
- SSE o WebSocket exigiría conexiones largas, afinidad de instancia o un canal entre instancias (`LISTEN/NOTIFY`), y la decisión del cerebro es "sin WebSocket en v1" (`CEREBRO.md` §2).
- El sondeo se detiene solo cuando el pedido llega a `entregado`.
- Evolución documentada: `GET /me/pedidos/activo/eventos` con SSE alimentado por `LISTEN pedidos_<clienteId>`, cuando la SPEC 18 mida que el sondeo pesa.

## 8 · Rendimiento

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 03 | Sin llamadas duplicadas | `PedidoDto` trae componentes, historial, pago y motivo: la web no pide nada más para "Mi pedido" ni para el seguimiento | e2e: la respuesta de `POST /pedidos` cumple `esquemaPedidoDto` |
| 07 | Colas | Notificaciones por outbox + pg-boss; procesado de la imagen en `imagenes.procesar` | La petición responde sin esperar la notificación (prueba con el publicador detenido) |
| 08 | Sin N+1 | `select` anidado con `relationJoins` | Prueba de integración que cuenta consultas: `GET /me/pedidos/activo` = 1 consulta; `GET /me/pedidos?mes=` = 1 |
| 12 | Tiempos límite | `statement_timeout` y tiempo límite de 15 s por petición (SPEC 02) | — |
| 16 | Paralelo | Lista + contador de notificaciones con `Promise.all`; consultas de configuración, nutrición y clientes del paso 2–8 con `Promise.all` donde no dependen entre sí (plan + control + configuración + datos del cliente) | Traza OTel con tramos solapados |
| 17 | Índices | Tabla §3 | `EXPLAIN ANALYZE` en la SPEC 18 |
| 24 | Columnas necesarias | `SELECT_PEDIDO_CLIENTE` y `SELECT_RESUMEN`; nunca `comprobantes_pago` ni `archivos` en lecturas del cliente | Revisión de código |

Paralelo en la creación: los pasos 2, 3 y 4 y las lecturas de `datosParaPedido` y `direccionDeEntrega` se piden juntos con `Promise.all`, y después se evalúan **en el orden** de §5.1 para que el error sea siempre el mismo que en el mock.

## 9 · Seguridad

- **Roles**: solo `cliente`. El equipo recibe 403 `SIN_PERMISO`.
- **Anti-IDOR**: el `clienteId` sale de la sesión. `GET /me/...` filtra por `cliente_id`. El reenvío y la notificación ajenos responden 404, nunca 403. La clave de idempotencia de otro cliente responde 409 sin revelar el pedido.
- **Validación**: DTO estricto (`whitelist`, `forbidNonWhitelisted`), textos sin `<`, `>` ni control, multipart con límites de la SPEC 02 (5 MB, 3 archivos, 20 campos) y firma real del archivo.
- **Archivos**: el comprobante se re-codifica a WebP sin EXIF (SPEC 02) y solo se sirve por URL firmada al administrador (SPEC 14). La web del cliente nunca recibe la URL.
- **PII**: los eventos solo llevan ids, código, montos y el motivo del pago. Las alergias del pedido son datos de salud: solo se devuelven al propio cliente y al equipo (SPEC 15). Los logs no imprimen `datos` del multipart.
- **CSRF**: obligatorio en los `POST`.
- **Límite de frecuencia**: 10 por minuto por cliente en creación y reenvío.

## 10 · Uso en las webs

### 10.1 Consumo

| Endpoint | Archivo de `ambrosia-frontend` | `// TODO:` que se resuelve (SPEC 19) |
|---|---|---|
| `POST /pedidos` | `src/modulos/pago/infraestructura/fabrica-repositorio-pagos.ts` (nuevo `http/repositorio-pagos-http.ts` con `aCrearPedidoDto` y `aPedidoConfirmado` de `mappers/mapeador-pedido.ts`) | `fabrica-repositorio-pagos.ts:6` "devolver crearRepositorioPagosHttp() (GET /pagos/datos y POST /pedidos en multipart/form-data con la imagen del comprobante) cuando USAR_MOCKS sea false (SPEC 16)." |
| `POST /pedidos` (imagen) | `src/mock-server/handlers/pedidos.ts` | `pedidos.ts:168` "el backend guardará la imagen del comprobante (multipart/form-data) para que el equipo verifique el pago (SPEC 16)." (se borra con el `mock-server`) |
| `GET /me/pedidos/activo` | `src/modulos/seguimiento/infraestructura/fabrica-repositorio-seguimiento.ts` (`http/repositorio-seguimiento-http.ts`, 404 → `null`, `aPedidoActivo`) | `fabrica-repositorio-seguimiento.ts:6` "devolver crearRepositorioSeguimientoHttp() (GET /me/pedidos/activo, 404 → null) cuando USAR_MOCKS sea false (SPEC 16)." |
| Sondeo de 15 s | `src/modulos/seguimiento/componentes/hooks/use-pedido-activo.ts` | `use-pedido-activo.ts:13` "el estado lo cambia la cocina en el backend (GET /me/pedidos/activo); evaluar notificación push o SSE en lugar del sondeo de 15 s (SPEC 16)." Se resuelve **manteniendo** `INTERVALO_SEGUIMIENTO_MS = 15_000` (§7.7) y se quita el TODO |
| `GET /me/pedidos?mes=` | `src/modulos/historial-pedidos/infraestructura/fabrica-repositorio-historial.ts` | `fabrica-repositorio-historial.ts:6` "devolver crearRepositorioHistorialHttp() (GET /me/pedidos?mes=YYYY-MM) cuando USAR_MOCKS sea false (SPEC 16)." |
| `GET /me/notificaciones`, `POST /me/notificaciones/{id}/leida` | `src/modulos/notificaciones/infraestructura/fabrica-repositorio-notificaciones.ts` | `fabrica-repositorio-notificaciones.ts:6` "devolver crearRepositorioNotificacionesHttp() (GET /me/notificaciones, POST /me/notificaciones/{id}/leida) cuando USAR_MOCKS sea false (SPEC 16)." |
| `POST /me/pedidos/{id}/comprobante` | Nuevo: el puerto `RepositorioSeguimiento` suma `reenviarComprobante(pedidoId, archivo, origen)` y la pantalla de seguimiento muestra "Vuelve a subir tu captura" con el `motivoRechazo` | Sin TODO previo; lo construye la SPEC 19 |

### 10.2 Cambios de contrato para la web del cliente

| Archivo | Cambio |
|---|---|
| `src/api/pago.contrato.ts` | `esquemaMetodoPagoDto` deja de ser `z.enum(["yape","plin","transferencia"])`. En el pedido pasa a `z.string().regex(/^[a-z0-9:-]{1,40}$/)` (entrada) y a `z.object({ id, nombre })` (salida). Los datos de pago por método los define la SPEC 07 |
| `src/api/pedidos.contrato.ts` | `esquemaCrearPedidoDto.metodoPago` = id; `esquemaPedidoDto.metodoPago` = `{ id: esquemaId, nombre: z.string().trim().min(1).max(40) }`; nuevo `motivoRechazo: z.string().trim().min(1).max(200).nullable()`; `plato.notaCocina` excluye `<` y `>` (regex `^[^<>\p{Cc}]*$`) |
| `src/api/endpoints.ts` | `pedidos.reenviarComprobante: { metodo: "POST", ruta: "/me/pedidos/{id}/comprobante" }` |
| `src/modulos/pago/dominio/metodo-pago.ts` | `MetodoPago` pasa de enum a id de método activo |
| `src/modulos/pago/componentes/pago.textos.ts` | `NOMBRES_METODO` (línea 4) deja de hacer falta: el nombre llega en `metodoPago.nombre` (línea 75) |
| `PedidoDto.franja` | Puede ser `{ id: "inmediata", inicio, fin }` si la configuración ofrece la franja inmediata |
| `PedidoDto.plato.componentes` | La ensalada llega con la `porcionFija` del admin (150 o 300 g) y la bebida con 250 ml |
| Alérgenos | Desaparece la validación de alérgenos en el pedido. `PedidoDto.alergias` sigue igual (texto copiado del perfil para la cocina), pero un plato ya no se rechaza por alergias |

### 10.3 Web del admin

Sin consumo directo. Los pedidos que crea esta spec aparecen en las pantallas de las SPEC 14 y 15.

## 11 · Pruebas

### 11.1 Unitarias (`*.spec.ts`)

**`etiquetaFranja`**

| Entrada | Esperado |
|---|---|
| `("12:00","12:30")` | `12:00 – 12:30` |
| `("12:30","13:00")` | `12:30 – 1:00` |
| `("13:30","14:00")` | `1:30 – 2:00` |

La franja inmediata se prueba en la SPEC 07 (`franjaPorId("inmediata")`).

**`cambiosDelPedido`**

| Caso | Esperado |
|---|---|
| Base "Arroz blanco", elegido "Quinua cocida", sin ensalada, bebida "Chicha morada con stevia", sin cubiertos | `["Quinua cocida en vez de arroz blanco", "Sin ensalada", "Chicha morada con stevia", "Sin cubiertos"]` |
| Base = elegido, con ensalada "Ensalada mediana", sin bebida, con cubiertos | `["Ensalada mediana", "Sin bebida"]` |

**`describirPlato`**: componentes del caso de referencia y `cubiertos = true` → `Arroz blanco 265 g · Chicha morada con stevia 250 ml · Ensalada mediana 150 g · Con cubiertos`.

**`CrearPedidoUseCase` con fakes** (nutrición, configuración, `ServicioPorcion` real sobre un repositorio en memoria, clientes, archivos, repositorio en memoria, `RelojFijo` 2026-11-27 10:20 Lima). Caso de referencia: Carlos de la semilla (85 kg), la fila "Seco + arroz + chicha + ensalada mediana" de la SPEC 12 §11.2:

- Metas del almuerzo: `{ kcal: 964, proteinaG: 54, carbohidratosG: 115, grasaG: 32 }` (SPEC 10 §11.2 B).
- Elección: Seco de pollo + Arroz blanco + Chicha morada con stevia + Ensalada mediana, delivery en zona `chiclayo` (500 céntimos), franja `12:30-13:00`, método `yape`.
- Macros por 100 g de la semilla del admin: Seco 15.4 / 8 / 4.9 (138 kcal, 690 céntimos), Arroz 3 / 28 / 0 (124 kcal, 400), Chicha 0 / 3 / 0 (12 kcal, 160 por 100 ml), Ensalada mediana 1 / 3.3 / 0 (17 kcal) con porción fija 150 g y 300 céntimos.

| Esperado | Valor |
|---|---|
| Componentes (cantidad, precio) | Seco 350 g · 2420; Arroz 265 g · 1060; Chicha 250 ml · 400; Ensalada mediana 150 g · 300 |
| kcal por componente | 483, 329, 30, 26 |
| `plato.kcal` / macros | 867 · P 63 · C 115 · G 17 |
| `subtotalCentimos` / `costoEntregaCentimos` / `totalCentimos` | 4180 / 500 / 4680 |
| `codigo` (primer pedido) | `AM-1024` |
| `franja` | `{ id: "12:30-13:00", inicio: "12:30", fin: "13:00" }` y etiqueta guardada `12:30 – 1:00` |
| `cambios` | `["Ensalada mediana", "Chicha morada con stevia"]` |
| `historialEstados` | `[{ estado: "recibido", en: "2026-11-27T15:20:00.000Z" }]` |
| Outbox | 1 evento `pedido.creado` con `{ pedidoId, clienteId, codigo: "AM-1024", totalCentimos: 4680 }` |

Los números son los de la SPEC 12 §11.2 (referencia única de la porción). Si cambian allí, se actualiza esta tabla.

**Orden de errores** (un caso por fila, todo lo demás válido):

| Situación | Error |
|---|---|
| Clave ya usada por el mismo cliente con los pedidos cerrados | 200 con el pedido original (no 422) |
| Clave de otro cliente | 409 `CONFLICTO` `Esa clave ya se usó en otro pedido.` |
| Sin plan **y** fuera de horario | 409 `Primero calcula tu plan calórico.` |
| Con plan, sin control | 409 `Primero haz tu Control Diario Calórico de hoy.` |
| 11:00 con `hora_fin_pedidos = "11:00"` | 422 `PEDIDOS_CERRADOS` con `llámanos al 123 123 123.` |
| 07:59 con `hora_inicio_pedidos = "08:00"` e `ignorar_horario = false` | 422 `PEDIDOS_CERRADOS` |
| `ignorar_horario = true` a las 15:00 | Se crea |
| Plato que no está en el menú de hoy | 422 `Ese plato ya no está en el menú de hoy.` |
| Bebida de tipo `ensalada` | 422 `Esa opción no está disponible para este plato.` |
| `franjaId = "inmediata"` con `inmediata_activa = false` | 422 `Elige un horario de entrega válido.` |
| `franjaId = "inmediata"` a las 23:59 (`fin ≤ inicio`) | 422 `Elige un horario de entrega válido.` |
| Delivery sin dirección | 422 `Agrega tu dirección de entrega.` |
| Dirección fuera de la caja de `chiclayo` | 422 `Aún no llegamos a esa zona. Por ahora repartimos en Chiclayo; puedes elegir recojo en el local.` |
| Método `plin` desactivado | 422 `Elige un método de pago disponible.` |
| Comprobante rechazado por `RecepcionImagenes` | 422 `ARCHIVO_INVALIDO` |
| Ya hay un pedido hoy con otra clave | 409 `PEDIDO_YA_EXISTE` `Ya tienes un pedido para hoy.` |

**Notificaciones**

- `pago.rechazado` con motivo de 200 caracteres → `mensaje.length === 240` y termina en `…`.
- `pedido.estado_cambiado` `en_camino` con `AM-1024` → `El repartidor ya salió con tu pedido AM-1024.`
- `marcarLeida` dos veces conserva el primer `leidaEn`.

**`ReenviarComprobanteUseCase`** (con un fake de `ComandosPedidos`): pedido `rechazado` de hoy → `por_confirmar`, `motivoRechazo = null`, 1 evento `pago.reenviado`; `pago_no_rechazado` → 409; `de_otro_dia` → 409; `no_encontrado` (pedido de otro cliente) → 404 y sin evento. `PrismaComandosPedidos.registrarComprobante` se prueba en integración con los mismos cuatro casos.

### 11.2 Integración (Testcontainers)

- Dos `POST /pedidos` simultáneos del mismo cliente con claves distintas → uno crea y el otro recibe `PEDIDO_YA_EXISTE`; en la base hay 1 fila.
- Dos `POST /pedidos` simultáneos con la **misma** clave → los dos devuelven el mismo `id`; 1 fila.
- 50 pedidos de 50 clientes en paralelo → códigos `AM-1024` a `AM-1073`, sin repetir.
- La transacción revertida (error forzado después del `INSERT`) no deja eventos en el outbox ni filas en `pedidos_componentes`.
- `GET /me/pedidos/activo` ejecuta 1 consulta SQL (contador de consultas de Prisma).
- Retención: 55 eventos para un cliente → 50 filas en `notificaciones`, las 50 más recientes.
- El mismo evento entregado dos veces → 1 notificación.

### 11.3 E2E (Supertest, app real)

1. Carlos (semilla) con el pedido `AM-1024` de hoy: `GET /me/pedidos/activo` → 200, `estado = "en_cocina"`, `metodoPago = { id: "yape", nombre: "Yape" }`.
2. Cliente nuevo con plan y control: `POST /pedidos` multipart con un PNG de 10 KB → 201; repetirlo con la misma clave → 200 y el mismo `codigo`.
3. Sin `X-CSRF-Token` → 403 `CSRF_INVALIDO`.
4. Con la sesión de `cocinero@ambrosia.com` → 403 `SIN_PERMISO`.
5. `.exe` renombrado a `.png` → 422 `ARCHIVO_INVALIDO`. Archivo de 6 MB → 422 `ARCHIVO_INVALIDO`. Sin la parte `comprobante` → 422 `ARCHIVO_INVALIDO`.
6. `Idempotency-Key` distinta de `datos.claveIdempotencia` → 422 `VALIDACION`.
7. `GET /me/pedidos?mes=2026-13` → 422; `?mes=2026-11` de Carlos → 6 pedidos, el primero `AM-1024`.
8. Pago rechazado por el admin (SPEC 14) → la notificación `No pudimos confirmar tu pago` aparece en `GET /me/notificaciones` en < 5 s; `POST /me/pedidos/{id}/comprobante` → 200 `estadoPago = "por_confirmar"` y `motivoRechazo = null`; el pedido vuelve a `GET /admin/pagos/pendientes`.
9. `POST /me/notificaciones/{id}/leida` con el id de otra persona → 404.

## 12 · Criterios de aceptación

1. `POST /pedidos` revisa en el orden de §5.1 y responde los mensajes textuales de §4.1.
2. Precios, gramos, kcal, macros, costo, total, detalle y cambios los calcula el servidor; cambiar `tamanoBytes` o mandar campos extra no altera nada (los extra dan 422).
3. El reintento con la misma clave devuelve el mismo pedido con 200 y no crea otra fila ni otro evento.
4. Un segundo pedido del día da 409 `PEDIDO_YA_EXISTE`, también con peticiones simultáneas (único `(cliente_id, dia)`).
5. El código sale de `pedido_numero_seq` (`AM-1024` el primero).
6. Pedido, componentes, historial, comprobante y evento se guardan en una sola transacción.
7. `GET /me/pedidos/activo` devuelve el pedido de hoy en cualquier estado y 404 textual sin pedido.
8. `GET /me/pedidos?mes=` cumple `PedidosDelMesDto` y ordena del más reciente al más antiguo.
9. El reenvío solo funciona con pago rechazado del pedido propio de hoy y deja el pago en `por_confirmar`.
10. Cada evento crea una sola notificación, con los textos de §4.3, y nunca hay más de 50 por cliente.
11. Las respuestas cumplen los esquemas Zod actualizados de `ambrosia-frontend/src/api` (prueba de contrato en la SPEC 19).
12. `pnpm verificar`, `pnpm test:integracion` y `pnpm test:e2e` en verde; cobertura ≥ 90 % en `domain` y `application` de los tres módulos.

## 13 · Supuestos y pendientes

- Los puertos públicos de §7.1 son los de la tabla única de la SPEC 02 §5.1.
- La franja inmediata se guarda con el `inicio` y el `fin` que da `franjaPorId("inmediata")` al crear el pedido (SPEC 07 §7.4), la misma regla que muestra `GET /config/entrega`.
- El local de recojo del pedido es el primer punto `activo` por `orden` (`localRecojo()`). La SPEC 07 exige `lat`/`lng` en los puntos activos; la base los deja anulables para los `proximamente`.
- `LocalRecojoDto.direccion` y `PedidoDto.local.direccion` admiten 160 caracteres, igual que `puntos_recojo.direccion` (SPEC 07 §10.2).
- Los ids de franjas, zonas, puntos y métodos siguen `^[a-z0-9:-]{1,40}$` en las dos webs (SPEC 07); el id de franja es `HH:mm-HH:mm`.
- 201 para el pedido nuevo y 200 para el repetido. La web trata los dos como éxito.
- `GET /me/pedidos?mes=` incluye el pedido de hoy (como el mock). Si la web quiere excluirlo, lo filtra con `usePedidoDeHoy`.
- `pago.rechazado` lleva el motivo en el evento por decisión del plan; si se prefiere no tener texto libre en el outbox, el manejador puede leer `motivo_rechazo` por `pedidoId`.
- El reenvío no usa idempotencia propia: un reintento después del éxito responde 409 `Tu pago no necesita una nueva captura.` y la web vuelve a pedir el pedido activo.
- Pendiente del dueño: si el motivo del rechazo debe ser obligatorio (SPEC 14).
