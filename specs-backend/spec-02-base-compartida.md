# SPEC 02 · Base compartida

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01 · Cerebro: `ambrosia-backend/CEREBRO.md` §2–§8

## 1 · Objetivo

Construir las piezas que todos los módulos reutilizan, para que ningún módulo de negocio las reinvente:

- Dominio base y puertos transversales (reloj de Lima, IDs, transacción, eventos).
- Outbox con cola.
- Caché en memoria y paginación.
- Filtro de errores Problem Details, logs, trazas y seguridad HTTP.
- Cifrado de datos personales.
- Archivos y correo.
- Auditoría y métricas web.

## 2 · Alcance

**Entra**
- `src/shared/**`
- Módulos `archivos`, `auditoria` y `metricas`.
- Tablas transversales (definidas en la SPEC 03, usadas aquí).
- `GET /api/v1/archivos/:clave`
- `POST /api/v1/metricas-web`

**No entra**
- Autenticación (guards concretos de JWT): SPEC 04. Aquí solo se dejan los decoradores y el contrato del guard.

## 3 · Modelo de datos

Usa las tablas `eventos_outbox`, `eventos_procesados`, `eventos_seguridad`, `auditoria`, `archivos` y `metricas_web` de la SPEC 03. Esta spec se puede implementar con un esquema provisional que la SPEC 03 reemplaza; el orden recomendado es implementar la SPEC 03 §4 (tablas transversales) al empezar esta.

## 4 · Dominio compartido (`src/shared/domain`)

| Archivo | Contenido |
|---|---|
| `entidad.ts` | `abstract class Entidad<TId>` con `id` de solo lectura y `igualA(otra)` |
| `agregado.ts` | `abstract class Agregado<TId> extends Entidad<TId>` con `registrarEvento(e)` y `extraerEventos(): EventoDominio[]` |
| `objeto-valor.ts` | `abstract class ObjetoValor<T>` inmutable con `igualA` |
| `evento-dominio.ts` | `interface EventoDominio { id: string; tipo: string; agregado: string; agregadoId: string; ocurridoEn: Date; datos: Record<string, string \| number \| boolean \| null> }`. Los `string` de `datos` son ids, códigos o un texto corto no personal (por ejemplo el motivo de rechazo de un pago, ≤ 200). Nunca PII |
| `error-dominio.ts` | `abstract class ErrorDominio extends Error { abstract readonly codigo: CodigoError; campos?: Record<string,string> }` y subclases `ErrorNoEncontrado`, `ErrorConflicto`, `ErrorTransicionInvalida`, `ErrorValidacion`, `ErrorReglaNegocio`, `ErrorSinPermiso`, `ErrorNoAutenticado`, `ErrorDemasiadosIntentos(reintentarEn)` |
| `codigos-error.ts` | Unión literal con todos los códigos de `CEREBRO.md` §6 |
| `resultado.ts` | `type Resultado<T, E> = { ok: true; valor: T } \| { ok: false; error: E }` |
| `valores/centimos.vo.ts` | Entero ≥ 0 con `sumar`, `multiplicarPorGramos(gramos, base)` y `redondearA10()` |
| `valores/dia-lima.vo.ts` | `YYYY-MM-DD` validado (fecha que existe) con `siguiente()`, `anterior()` y `mes()` |
| `valores/hora.vo.ts` | `HH:mm` con `aMinutos()` y `antesDe(otra)` |
| `valores/texto-seguro.vo.ts` | Recorta y rechaza `<`, `>` y caracteres de control |
| `texto/normalizar.ts` | `normalizarClave(texto)`: NFD sin marcas, minúsculas y espacios colapsados. Se usa para comparar nombres sin tildes ni mayúsculas |
| `texto/capitalizar.ts` | Primera letra mayúscula y el resto en minúscula |
| `numeros/redondeo.ts` | `redondear(n)`, `redondear1(n)`, `redondear2(n)` (`Math.round(n*100)/100`), `redondearAMultiplo(n, paso)` y `acotar(n, min, max)` |
| `fechas/dias-habiles.ts` | `sumarDiasHabiles(dia, n, feriados: Set<string>)`: avanza desde el día siguiente y cuenta solo lunes a viernes que no son feriado |

Todo esto es TypeScript puro y lleva pruebas unitarias.

## 5 · Puertos compartidos (`src/shared/application/ports`)

| Puerto | Símbolo | Métodos |
|---|---|---|
| `Reloj` | `RELOJ` | `ahora(): Date`; `hoyLima(): DiaLima`; `horaLima(): Hora`; `anioLima(): number` |
| `GeneradorId` | `GENERADOR_ID` | `siguiente(): string` (UUID v7) |
| `UnidadDeTrabajo` | `UNIDAD_DE_TRABAJO` | `ejecutar<T>(fn: (tx: ContextoTransaccion) => Promise<T>): Promise<T>`. Anidada: si ya hay una transacción activa (guardada en `AsyncLocalStorage`), la reutiliza y llama `fn(tx)` sin abrir otra ni un savepoint |
| `ContextoTransaccion` | — | Objeto opaco que los repositorios Prisma aceptan como parámetro opcional (`tx?`) |
| `Outbox` | `OUTBOX` | `agregar(eventos: EventoDominio[], tx): Promise<void>` |
| `ColaTrabajos` | `COLA_TRABAJOS` | `encolar(nombre: NombreCola, datos, opciones?: { claveUnica?: string; retrasoSegundos?: number }): Promise<void>` |
| `Cache` | `CACHE` | `obtenerO<T>(clave, ttlSegundos, cargar: () => Promise<T>): Promise<T>`; `invalidar(prefijo)`. La implementación `CacheMemoria` acepta `{ maximo }` (500 por defecto) para crear cachés aparte, como `CACHE_GEO` (SPEC 09) |
| `CifradorPii` | `CIFRADOR_PII` | `cifrar(texto): string`; `descifrar(cifrado): string`; `huella(texto): string` (HMAC-SHA256 en hex) |
| `AlmacenArchivos` | `ALMACEN_ARCHIVOS` | `guardar(clave, datos: Buffer, meta: { tipo; bytes }): Promise<void>`; `urlPublica(clave): string`; `urlFirmada(clave, segundos): string`; `leer(clave): Promise<Buffer>`; `borrar(clave): Promise<void>` |
| `ServicioCorreo` | `SERVICIO_CORREO` | `enviar({ para, asunto, texto, html?, adjuntos? }): Promise<void>`, con `adjuntos?: { nombre: string; tipo: string; datos: Buffer }[]` (SPEC 17). Solo se llama desde el trabajo `correo.enviar` |
| `RegistroSeguridad` | `REGISTRO_SEGURIDAD` | `registrar(evento: { tipo; usuarioId?; actorId?; ip?; agente?; datos? }): Promise<void>` |
| `RegistroAuditoria` | `REGISTRO_AUDITORIA` | `registrar({ actorId; actorRol; accion; recurso; recursoId; datos? }, tx?): Promise<void>` |

Tipos compartidos en `src/shared/application`:
- `pagina.ts`: `ConsultaPagina { pagina: number; tamano: number }`, `Pagina<T> { items: T[]; total: number; pagina: number; tamano: number }` y la función `paginar` (`skip = (pagina-1)*tamano`, `take = tamano`).
- `actor.ts`: `Actor { id: string; rol: "cliente" | "administrador" | "cocinero" | "repartidor" }`.
- `nombres-cola.ts`: lista de colas:
  - `correo.enviar`: carga `{ plantilla: string; recursoId: string }`, sin PII. El trabajador busca la plantilla en `RegistroPlantillasCorreo` y arma el correo leyendo el recurso (SPEC 17 §7.3)
  - `notificaciones.crear`
  - `imagenes.procesar`
  - `comprobantes.procesar`
  - `outbox.publicar`
  - `limpieza.diaria`

### 5.1 Puertos públicos entre módulos

Un módulo solo usa otro módulo por estos puertos (o por eventos, §5.2). Cada uno vive en `src/modules/<modulo>/application/public/<archivo>`, se registra con un `Symbol` en `UPPER_SNAKE_CASE` y lo exporta el módulo Nest dueño. Es la lista única: un puerto o un método nuevo se agrega aquí y en la spec dueña antes de usarlo (`CEREBRO.md` §3.1).

- **Lectura**: no escribe. Los métodos con `tx?` leen dentro de la transacción del llamador cuando se la pasa.
- **Comando**: escribe de forma idempotente y recibe el `ContextoTransaccion` del llamador, así todo se confirma o se revierte junto.

| Módulo | Puerto (archivo en `application/public/`) | Tipo | Métodos con firma | Lo usan | Spec |
|---|---|---|---|---|---|
| `autenticacion` | `RevocadorSesiones` (`revocador-sesiones.ts`, `REVOCADOR_SESIONES`) | comando | `revocarDeUsuarioEquipo(usuarioId: string, motivo: MotivoRevocacionExterna, opciones: { conservarFamiliaId?: string }, tx: ContextoTransaccion): Promise<number>`; `revocarDeCliente(clienteId: string, motivo: "titular_invalido", tx: ContextoTransaccion): Promise<number>` | `equipo` (06), `clientes` (09 §5.1) | 04 |
| `archivos` | `RecepcionImagenes` (`recepcion-imagenes.ts`, `RECEPCION_IMAGENES`) | comando | `recibir(entrada: { datos: Buffer; proposito: PropositoArchivo; subidoPor: string \| null }, tx?: ContextoTransaccion): Promise<{ archivoId: string; clave: string }>`. Lanza `ArchivoInvalido` (422 `ARCHIVO_INVALIDO`) | `catalogo` (08), `pedidos` y `pagos` (13), `reclamaciones` (17) | 02 |
| `archivos` | `ConsultaArchivos` (`consulta-archivos.ts`, `CONSULTA_ARCHIVOS`) | lectura | `obtener(id: string): Promise<{ id: string; clave: string; estado: "pendiente" \| "listo"; proposito: PropositoArchivo } \| null>`; `estados(ids: string[]): Promise<Map<string, "pendiente" \| "listo">>`; `urlFirmada(id: string, segundos: number): Promise<string \| null>` (`null` si no existe o no está `listo`) | `catalogo` (08: `estados`), `pagos` (14: `obtener`, `urlFirmada`) | 02 |
| `clientes` | `CuentasClientes` (`cuentas-clientes.ts`, `CUENTAS_CLIENTES`) | comando | `registrarDesdeGoogle(identidad: { sub: string; correo: string; nombre: string }, tx: ContextoTransaccion): Promise<{ cuenta: CuentaClientePublica; nueva: boolean; anonimizada: boolean }>`; `obtenerCuentaActiva(id: string): Promise<CuentaClientePublica \| null>` | `autenticacion` (05) | 05 |
| `clientes` | `ConsultaClientes` (`consulta-clientes.ts`, `CONSULTA_CLIENTES`) | lectura | `datosParaPedido(clienteId: string): Promise<DatosClienteParaPedido \| null>`; `direccionDeEntrega(clienteId: string): Promise<DireccionClienteVigente \| null>`; `datosIniciales(clienteId: string): Promise<DatosInicialesCliente \| null>`; `paraAsistente(clienteId: string): Promise<ClienteParaAsistente \| null>`; `nombres(ids: string[]): Promise<Map<string, string>>`; `contactos(ids: string[]): Promise<Map<string, ContactoCliente>>`; `idsPorNombre(texto: string, limite: number): Promise<string[]>` | `nutricion` (10: `datosIniciales`), `asistente` (11: `paraAsistente`), `pedidos` (13: `datosParaPedido`, `direccionDeEntrega`; 15: `nombres`, `contactos`, `idsPorNombre`), `pagos` (14: `nombres`) | 09 |
| `clientes` | `ComandosClientes` (`comandos-clientes.ts`, `COMANDOS_CLIENTES`) | comando | `reemplazarListas(clienteId: string, listas: { alergias: string[]; noMeGusta: string[] }, tx: ContextoTransaccion): Promise<void>` | `asistente` (11) | 09 |
| `equipo` | `CredencialesEquipo` (`credenciales-equipo.ts`, `CREDENCIALES_EQUIPO`) | lectura y comando | `buscarPorCorreo(correo: string): Promise<CredencialEquipo | null>`; `buscarPorId(id: string): Promise<CredencialEquipo | null>`; `actualizarHash(id: string, hashContrasena: string, tx?: ContextoTransaccion): Promise<void>`; `estadoTitular(id: string): Promise<{ rol: RolEquipo; activo: boolean } | null>` | `autenticacion` | 04 |
| `equipo` | `ConsultaEquipo` (`consulta-equipo.ts`, `CONSULTA_EQUIPO`) | lectura | `obtenerRepartidorActivo(id: string, tx?: ContextoTransaccion): Promise<RepartidorPublico \| null>`; `nombres(ids: string[]): Promise<Map<string, string>>`; `repartidores(opciones: { incluirIds: string[] }): Promise<RepartidorPublico[]>` | `pedidos` (15) | 06 |
| `configuracion` | `ConsultaConfiguracion` (`consulta-configuracion.ts`, `CONSULTA_CONFIGURACION`) | lectura | `estadoPedidos(): Promise<EstadoPedidos>`; `franjasActivas(): Promise<FranjaVigente[]>`; `franjaPorId(id: string): Promise<FranjaVigente \| null>`; `zonaActivaQueContiene(lat: number, lng: number): Promise<ZonaVigente \| null>`; `zonaPorId(id: string): Promise<ZonaVigente \| null>`; `distritosActivos(): Promise<string[]>`; `localRecojo(): Promise<LocalVigente>`; `metodoPagoActivoPorId(id: string): Promise<MetodoPagoVigente \| null>`; `feriadosDelAnio(anio: number): Promise<Set<string>>`; `porcionBebidaMl(): Promise<number>`; `proveedor(): Promise<ProveedorDto>`; `versionConsentimiento(): Promise<string>` | `clientes` (09), `catalogo` (12), `pedidos` (13, 15), `reclamaciones` (17) | 07 |
| `catalogo` | `ConsultaCatalogo` (`consulta-catalogo.ts`, `CONSULTA_CATALOGO`) | lectura | `menuDelDia(dia: string): Promise<MenuVigente>`; `itemDelMenu(dia: string, platoId: string): Promise<ItemDelMenuVigente \| null>` | Ningún otro módulo en v1. Dentro de `catalogo` lo usa el menú del cliente (12) | 08 |
| `catalogo` | `ServicioPorcion` (`servicio-porcion.ts`, `SERVICIO_PORCION`) | lectura | `calcular(entrada: { clienteId: string; platoId: string; eleccion: { carbohidrato: string; bebida: string \| null; ensalada: string \| null }; tx?: ContextoTransaccion }): Promise<Resultado<PorcionCalculada, "plato_fuera_del_menu" \| "opcion_invalida" \| "sin_control_de_hoy">>` | `pedidos` (13) | 12 |
| `nutricion` | `ConsultaNutricion` (`consulta-nutricion.ts`, `CONSULTA_NUTRICION`) | lectura | `obtenerPlan(clienteId: string, tx?: ContextoTransaccion): Promise<PlanCaloricoDto \| null>`; `obtenerControlDeHoy(clienteId: string, tx?: ContextoTransaccion): Promise<ControlDiarioDto \| null>`; `pesoActualKg(clienteId: string, tx?: ContextoTransaccion): Promise<number \| null>`; `datosNutricionales(clienteId: string, datos: { anioNacimiento: number; sexo: "hombre" \| "mujer" }): Promise<DatosNutricionalesDto \| null>`; `factoresActivos(): Promise<FactorActividad[]>`; `catalogoEjercicios(): Promise<EjercicioCatalogoDto[]>`; `metasDelAlmuerzo(clienteId: string, dia: string, tx?: ContextoTransaccion): Promise<MetasAlmuerzo \| null>`; `resumenClientes(clienteIds: string[], dia: string): Promise<Map<string, ResumenNutricional>>` | `clientes` (09: `datosNutricionales`; 16: `resumenClientes`), `asistente` (11), `catalogo` (12: `metasDelAlmuerzo`), `pedidos` (13: `obtenerPlan`, `obtenerControlDeHoy`) | 10 |
| `nutricion` | `ComandosNutricion` (`comandos-nutricion.ts`, `COMANDOS_NUTRICION`) | comando | `guardarMedidasDesdeChat(clienteId: string, medidas: MedidasDto, tx: ContextoTransaccion): Promise<void>`; `guardarControlDesdeChat(clienteId: string, entrada: { estrategiaProteina: EstrategiaProteina; ejercicios: EjercicioDelDia[] }, tx: ContextoTransaccion): Promise<void>` | `asistente` (11) | 10 |
| `nutricion` | `CalculadoraNutricional` (`calculadora-nutricional.ts`, `CALCULADORA_NUTRICIONAL`) | lectura (cálculo puro y síncrono) | `calcularImc`, `esGrasaValida`, `previsualizarMedidas`, `esObjetivoSeguro`, `construirCalendario`, `kcalEjercicio`, `proteinaDelDia`, `gramosProteinaPorKg`, `previsualizarControl` (firmas en la SPEC 10 §5.1) | `asistente` (11) | 10 |
| `pedidos` | `ComandosPedidos` (`comandos-pedidos.ts`, `COMANDOS_PEDIDOS`) | comando | `resolverPago(entrada: { pedidoId: string; resultado: "confirmado" \| "rechazado"; motivo?: string \| null; actorId: string }, tx: ContextoTransaccion): Promise<Resultado<PagoResuelto, "ya_resuelto" \| "no_encontrado">>`; `registrarComprobante(entrada: { pedidoId: string; clienteId: string; archivoId: string; origen: "captura_pago" \| "foto_historial" }, tx: ContextoTransaccion): Promise<Resultado<PagoResuelto, "no_encontrado" \| "de_otro_dia" \| "pago_no_rechazado">>` | `pagos` (13: `registrarComprobante`; 14: `resolverPago`) | 13 |
| `pedidos` | `ConsultaPagosDePedidos` (`consulta-pagos-de-pedidos.ts`, `CONSULTA_PAGOS_DE_PEDIDOS`) | lectura | `contarPendientes(): Promise<number>`; `listarPendientes(skip: number, take: number): Promise<PagoPendiente[]>`; `listarConfirmados(dia: string, skip: number, take: number): Promise<{ items: PagoConfirmado[]; total: number }>`; `paraResolver(pedidoId: string): Promise<PedidoParaResolver | null>`; `ultimoComprobante(pedidoId: string): Promise<ComprobanteReciente | null>` | `pagos` (13: `paraResolver`; 14: el resto) | 13 (crea el puerto con `paraResolver`), 14 (agrega los demás métodos) |
| `pedidos` | `ConsultaPedidosDeCliente` (`consulta-pedidos-de-cliente.ts`, `CONSULTA_PEDIDOS_DE_CLIENTE`) | lectura | `ultimoPedidoPorCliente(clienteIds: string[]): Promise<Map<string, Date>>`; `historial(clienteId: string, pagina: ConsultaPagina): Promise<PedidoHistorialLectura[]>`; `contarHistorial(clienteId: string): Promise<number>`; `notas(clienteId: string, pagina: ConsultaPagina): Promise<NotaDePedidoLectura[]>`; `contarNotas(clienteId: string): Promise<number>` | `clientes` (16) | 16 |

Los tipos de cada firma (`DatosClienteParaPedido`, `EstadoPedidos`, `PorcionCalculada`, `ResumenNutricional`…) se definen en la spec dueña, en el mismo archivo del puerto.

Fronteras de ESLint: `modules/<A>/**` solo importa `modules/<B>/application/public/**`; los `*.module.ts` de `infrastructure` pueden importar los `*.module.ts` de otro módulo para cablear Nest (SPEC 01 §8). Para evitar ciclos entre módulos Nest, `nutricion` publica `NutricionLecturaModule` (lectura y cálculo, sin importar `clientes`) aparte de `NutricionModule` (SPEC 10 §7.6).

### 5.2 Eventos del outbox

Los prefijos se quedan como están: `autenticacion.*` y `clientes.*` usan el módulo, el resto usa el agregado (decisión del dueño). Se publican en pg-boss como `evento.<tipo>` (§6.2). Los manejadores son idempotentes con `eventos_procesados`. Los `datos` llevan solo ids, códigos, números y, como excepción, un texto corto no personal.

| `tipo` | `agregado` (`agregadoId`) | `datos` | Lo publica (spec) | Lo consumen |
|---|---|---|---|---|
| `autenticacion.sesiones_revocadas` | `sesion` (id del titular) | `{ titularId }` | `autenticacion` (04), también por `RevocadorSesiones` desde `equipo` (06) | `autenticacion`: cada instancia invalida su caché de sesiones (04 §7.4) |
| `clientes.cliente_registrado` | `cliente` (`clienteId`) | `{ clienteId }` | `clientes` por `CuentasClientes` (05) | Nadie en v1 |
| `clientes.cliente_suprimido` | `cliente` (`clienteId`) | `{ clienteId }` | `clientes` (09 §5.1) | `nutricion` (10), `asistente` (11), `notificaciones` y `pedidos` (13): borran o anonimizan los datos del cliente |
| `configuracion.cambiada` | `configuracion` (`"1"`) | `{ bloque, version, anio: number \| null }` | `configuracion` (07) | `configuracion`: cada instancia invalida `config:`, `proveedor` y `feriados:` (07 §7.3) |
| `menu.cambiado` | `menu` (día o `"todos"`) | `{ dia: string \| null }` | `catalogo` (08) | `catalogo`: cada instancia invalida `menu:<dia>` o `menu:` (08 §7.6, 12 §7.2) |
| `archivo.descartado` | `archivo` (`archivoId`) | `{ archivoId }` | `catalogo` (08) | `archivos`: borra el archivo, sus variantes y su fila (§6.8) |
| `plan.actualizado` | `plan_calorico` (`clienteId`) | `{ registroId, caloriasObjetivoKcal }` | `nutricion` (10), también desde el chat (11) | Nadie en v1 |
| `pedido.creado` | `pedido` (`pedidoId`) | `{ pedidoId, clienteId, codigo, totalCentimos }` | `pedidos` (13) | `notificaciones` (13) |
| `pago.reenviado` | `pedido` (`pedidoId`) | `{ pedidoId, clienteId, codigo }` | `pagos` (13) | Nadie en v1 |
| `pago.confirmado` | `pedido` (`pedidoId`) | `{ pedidoId, clienteId, codigo }` | `pagos` (14) | `notificaciones` (13) |
| `pago.rechazado` | `pedido` (`pedidoId`) | `{ pedidoId, clienteId, codigo, motivo: string \| null }` (`motivo` ≤ 200, texto no personal) | `pagos` (14) | `notificaciones` (13) |
| `pedido.estado_cambiado` | `pedido` (`pedidoId`) | `{ pedidoId, clienteId, codigo, estado, tipoEntrega }` | `pedidos` (15) | `notificaciones` (13) |
| `reclamacion.registrada` | `reclamacion` (`reclamacionId`) | `{ reclamacionId, numero, adjuntos }` (`adjuntos` = cantidad) | `reclamaciones` (17) | `reclamaciones`: encola los dos correos (17 §7.3) |
| `reclamacion.respondida` | `reclamacion` (`reclamacionId`) | `{ reclamacionId, numero }` | `reclamaciones` (17 §6.4) | `reclamaciones`: encola el correo de respuesta al consumidor |

## 6 · Infraestructura compartida (`src/shared/infrastructure`)

### 6.1 Prisma

`prisma/prisma.service.ts`:
- `PrismaClient` con `onModuleInit` (`$connect`) y `onModuleDestroy`.
- El límite general de 5 s vale para **toda** consulta, dentro o fuera de transacción: lo fijan `ALTER DATABASE … SET statement_timeout` en `0001_inicial` y `ALTER ROLE ambrosia_app` en `scripts/crear-roles.sql` (SPEC 03 §5 y §5.1). `DATABASE_URL` lleva además `pool_timeout=10` (espera máxima por una conexión libre).
- Extensión de cliente que pone `SET LOCAL statement_timeout = DB_TIEMPO_LIMITE_MS` en cada transacción (permite bajarlo o subirlo en una transacción concreta, por ejemplo la semilla).
- Log de consultas > 200 ms como `warn` con la ruta de la petición.

`prisma/prisma-unidad-de-trabajo.ts`:
- `$transaction(async (tx) => fn(tx), { isolationLevel: "ReadCommitted", timeout: 10_000 })`.
- Guarda la `tx` activa en un `AsyncLocalStorage`. Si `ejecutar(fn)` se llama dentro de otra transacción, reutiliza la `tx` actual (sin abrir otra ni un savepoint) y llama `fn(tx)`. Así un comando público (§5.1) que llama a su propio caso de uso se une a la transacción del llamador (SPEC 11 §7.3).
- Los repositorios usan `tx ?? this.prisma`.

### 6.2 Outbox y cola

**`outbox/prisma-outbox.ts`**
- Inserta en `eventos_outbox` dentro de la misma `tx`.

**`queue/pg-boss.service.ts`**
- Inicia `PgBoss` con la misma `DATABASE_URL`, el esquema `pgboss` y `max: 4` conexiones (aparte de las 10 de Prisma).
- Al iniciar el módulo: crea las colas y define sus políticas.
  - Reintentos: 5, con `retryBackoff: true`.
  - Cola de fallos: `<nombre>.fallidos`.
- Al destruir el módulo: `stop({ graceful: true })`.

**`outbox/publicador-outbox.job.ts`** (`@nestjs/schedule`, cada 2 s)
- Ejecuta `SELECT ... FROM eventos_outbox WHERE procesado_en IS NULL ORDER BY ocurrido_en LIMIT 100 FOR UPDATE SKIP LOCKED` con `$queryRaw`.
- Por cada fila:
  - La publica en pg-boss con el nombre `evento.<tipo>` y `singletonKey = id`.
  - Marca `procesado_en`.
  - Si falla, incrementa `intentos` y guarda `ultimo_error` (≤ 500 caracteres).

**Suscripción de los módulos**
- Cada módulo registra sus manejadores con `ColaEventos.suscribir(tipo, manejador)`.
- Los manejadores son idempotentes. Cada uno se registra envuelto en `manejadorIdempotente(nombre, manejador)` (`shared/infrastructure/outbox/manejador-idempotente.ts`), que abre la transacción y:
  - inserta `(evento_id, nombre)` en `eventos_procesados` con `ON CONFLICT DO NOTHING`;
  - si no se insertó, sale sin llamar al manejador;
  - si se insertó, llama al manejador con la misma `tx`, así el registro y el efecto se confirman o se revierten juntos.
- Ningún caso de uso escribe `eventos_procesados` por su cuenta.

### 6.3 Caché

**`cache/cache-memoria.ts`**
- Implementa `Cache` con un `Map<string, { valor; expiraEn }>` y LRU simple. El constructor acepta `{ maximo }` (500 entradas por defecto); el módulo `clientes` crea otra instancia con `{ maximo: 2000 }` para la geocodificación (SPEC 09).
- `obtenerO` deduplica cargas concurrentes de la misma clave con un `Map<string, Promise>`.
- Invalidación por prefijo.

**Invalidación por evento**
- Los módulos invalidan al escribir, en el mismo proceso.
- Además, el manejador del evento `configuracion.cambiada` / `menu.cambiado` invalida en todas las instancias, porque cada instancia consume el evento de pg-boss con su propia suscripción `instancia-<id>`.

**Claves y TTL**

| Prefijo de clave | TTL |
|---|---|
| `config:` | 300 s |
| `menu:<dia>` | 60 s |
| `proveedor` | 3600 s |
| `feriados:<anio>` | 86400 s |
| `catalogos:` | 86400 s |

### 6.4 HTTP

**`filters/filtro-problemas.filter.ts`**: filtro global. Traduce:

| Origen | Resultado |
|---|---|
| `ErrorDominio` | `status` según la tabla de `CEREBRO.md` §6 |
| `ValidationError` de class-validator | 422 `VALIDACION` con `campos` en notación de puntos (`direccion.calle`, `consentimientos.0.tipo`) y mensajes en español de `mensajes.es.ts` |
| `ThrottlerException` | 429 `DEMASIADOS_INTENTOS` |
| Error de Postgres `57014` (`statement_timeout`) | 503 `SERVICIO_NO_DISPONIBLE` |
| `PayloadTooLarge` | 422 `ARCHIVO_INVALIDO` o 413 |
| Cualquier otra excepción | 500 `INTERNO` con mensaje genérico. La traza solo va al log |

- Siempre responde `Content-Type: application/problem+json` con los campos de `CEREBRO.md` §6.
- `traceId` sale del span activo de OpenTelemetry.

**Otras piezas HTTP**
- `pipes/validacion.pipe.ts`: `ValidationPipe` global configurado como pide el cerebro.
- `decorators/`: `@Publica()`, `@Roles(...roles)`, `@ActorActual()` y `@SinCsrf()`. Este último solo se usa en `/auth/refresh`, `/metricas-web` y `/reclamaciones`, que tienen sus propias defensas.
- `guards/`: contrato del guard de CSRF (`GuardCsrf`, global).
  - Rechaza 403 `CSRF_INVALIDO` en métodos no seguros si `X-CSRF-Token` ≠ cookie `csrf_token`, u `Origin`/`Referer` no está en `CORS_ORIGENES`.
  - Las rutas `@Publica()` sin cookies de sesión (por ejemplo `/sesion/google`) solo verifican `Origin`.
  - Los guards de JWT y de rol se implementan en la SPEC 04.
- `interceptors/tiempo-limite.interceptor.ts`: 9 s por petición (503 `SERVICIO_NO_DISPONIBLE` si se excede). Las webs cortan a 10 s (admin) y 15 s (cliente), así el servidor libera el trabajo antes. **Excepción**: las rutas multipart (`POST /pedidos`, `POST /me/pedidos/{id}/comprobante`, `POST /reclamaciones` y `PUT /admin/platos/{id}/foto`) llevan 60 s con el decorador `@TiempoLimite(60_000)`, porque la subida depende de la red del usuario. El procesado de la imagen sigue yendo por cola.
- `mensajes.es.ts`: diccionario `codigo → { titulo, mensaje }` y mensajes de validación (`isEmail` → "Escribe un correo válido.", `maxLength` → "Máximo {n} caracteres.", …).

**`main.ts`**: registra, en este orden:
1. `@fastify/helmet`, con CSP `default-src 'none'; frame-ancestors 'none'` porque la API solo sirve JSON e imágenes.
2. `@fastify/cookie`, con `COOKIE_SECRETO` para firmar `csrf_token`.
3. `@fastify/compress`, con `{ encodings: ["br","gzip"], threshold: 1024 }`.
4. `@fastify/multipart`, con `{ limits: { fileSize: ARCHIVOS_MAX_MB*1MB, files: 3, fields: 20 } }`.
5. CORS (solo defensa: con los `rewrites` de las webs las peticiones llegan del mismo origen, `CEREBRO.md` §2):
   - `origin`: la lista de `CORS_ORIGENES`.
   - `credentials: true`.
   - `allowedHeaders: ["Content-Type","X-CSRF-Token","Idempotency-Key"]`.
   - `maxAge: 600`.

**IP real**: `FastifyAdapter({ trustProxy: PROXIES_CONFIABLES })` con la lista de la variable (`CEREBRO.md` §7). Solo se lee `X-Forwarded-For` si la conexión viene de una de esas direcciones (los servidores de las dos webs, que reenvían con `rewrites`); si no, `request.ip` es la dirección de la conexión. El throttle, `eventos_seguridad` y los consentimientos usan `request.ip`.

**`ThrottlerModule`**: límites de `CEREBRO.md` §7, contados por la IP real (o por el actor, donde la spec lo diga). El almacén es **Postgres desde el inicio**, porque v1 corre con 2 instancias (SPEC 21 §12.2): `ThrottlerPostgres` (`shared/infrastructure/http/throttler-postgres.storage.ts`) implementa `ThrottlerStorage` de `@nestjs/throttler` sobre `limites_frecuencia` (SPEC 03), sin dependencias nuevas.
- `increment(clave, ttl)`: una sola sentencia atómica, `INSERT INTO limites_frecuencia (clave, contador, vence_en) VALUES ($1, 1, now() + $ttl) ON CONFLICT (clave) DO UPDATE SET contador = CASE WHEN limites_frecuencia.vence_en < now() THEN 1 ELSE limites_frecuencia.contador + 1 END, vence_en = CASE WHEN limites_frecuencia.vence_en < now() THEN now() + $ttl ELSE limites_frecuencia.vence_en END RETURNING contador, vence_en`.
- La clave es `<nombre del límite>:<huella>`, con un máximo de 200 caracteres. La huella es el HMAC-SHA256 de la IP o del id del actor con `PII_CLAVE_HASH`: la tabla nunca guarda una IP en claro (Ley N.° 29733).
- Si Postgres no responde, el guard deja pasar la petición y registra `warn`. El throttle es una defensa, no una regla de negocio.
- `limpieza.diaria` borra las filas con `vence_en < now()`.

### 6.5 Logs y trazas

**`logging/pino.config.ts`**
- `nestjs-pino` con `genReqId` (UUID v7).
- `redact` de las claves de `CEREBRO.md` §7, con `censor: "[oculto]"`.
- Serializador que enmascara correos (`c***@gmail.com`).
- Nivel según `LOG_NIVEL`.
- Cada línea incluye `traceId`.

**`telemetry/otel.ts`**
- Se carga antes que Nest (`node --import ./dist/telemetry/otel.js`).
- `NodeSDK` con `getNodeAutoInstrumentations()` (http, fastify, pg) y `PrismaInstrumentation`.
- Exportador OTLP si existe `OTEL_EXPORTER_OTLP_ENDPOINT`; si no, queda apagado.
- Interceptor `peticion-lenta.interceptor.ts`: registra `warn` con ruta, método, estado y duración si la petición tarda más de 500 ms.

### 6.6 Seguridad

**`security/cifrador-aes-gcm.ts`**
- Implementa `CifradorPii`.
- Cifrado:
  - IV aleatorio de 12 bytes.
  - Formato `v1:<iv_b64>:<tag_b64>:<datos_b64>`.
  - Clave de `PII_CLAVE_CIFRADO`.
- `huella`: HMAC-SHA256 con `PII_CLAVE_HASH`.

**`security/hash-token.ts`**
- `generarTokenOpaco()`: 32 bytes con `randomBytes`, en base64url.
- `hashToken(t)`: SHA-256 en hex.
- `compararSeguro(a, b)`: `timingSafeEqual`.

### 6.7 Reloj e IDs

**`reloj-sistema.ts`**
- `ahora = new Date()`.
- `hoyLima` y `horaLima` con `date-fns-tz` (`formatInTimeZone(ahora, "America/Lima", "yyyy-MM-dd")`).
- En pruebas se reemplaza por `RelojFijo`.

**`generador-uuid-v7.ts`**
- Implementa `GeneradorId` con `uuid` v7.

### 6.8 Módulo `archivos`

**Dominio**
- `TipoImagen`: `image/png | image/jpeg | image/webp`.
- `PropositoArchivo`: `foto_plato | comprobante_pago | adjunto_reclamacion`.
- Error `ArchivoInvalido` (`ARCHIVO_INVALIDO`).

**Caso de uso `RecibirImagen`** (lo expone el puerto público `RecepcionImagenes.recibir`, §5.1; los demás módulos nunca importan el caso de uso)
1. Recibe el buffer ya leído del multipart por el controlador del módulo que llama, cortado en `ARCHIVOS_MAX_MB`.
2. Detecta el tipo por firma con `file-type`. Si no es PNG, JPEG o WebP → 422 `ARCHIVO_INVALIDO` "Sube una imagen PNG, JPG o WebP de hasta 5 MB.".
3. Genera la clave `<proposito>/<yyyy>/<mm>/<uuidv7>.webp`.
4. Inserta en `archivos` con estado `pendiente`.
5. Encola `imagenes.procesar`.
6. Devuelve `{ archivoId, clave }`.

El original se guarda en `<clave>.orig` hasta que se procesa. Si recibe `tx`, el `INSERT` en `archivos` va en esa transacción; los llamadores de las SPEC 13 y 17 lo llaman antes de abrir la suya, y `limpieza.diaria` borra lo que quede sin referencia.

**Puerto público `ConsultaArchivos`** (`application/public/consulta-archivos.ts`, §5.1):
- `obtener(id)`: `select { id, clave, estado, proposito }`.
- `estados(ids)`: una sola consulta `WHERE id IN (...)` con `select { id, estado }`.
- `urlFirmada(id, segundos)`: `obtener(id)`; si no existe o no está `listo` → `null`; si no, `AlmacenArchivos.urlFirmada(clave, segundos)`.

**Evento `archivo.descartado`** (`{ archivoId }`, lo emite `catalogo` al cambiar o quitar una foto): el manejador de `archivos` borra el archivo, sus variantes (`@480.webp`) y su fila. Es idempotente: si la fila ya no existe, termina sin error.

**Trabajo `imagenes.procesar`**
- Ejecuta `sharp(original).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 })`, lo que quita EXIF y GPS.
- `foto_plato` genera además una variante `@480.webp` para las listas.
- Guarda la imagen, borra el original y marca `listo`.

**Adaptadores**
- `AlmacenDiscoLocal` (desarrollo):
  - Directorio `ARCHIVOS_DIRECTORIO`.
  - `urlPublica` = `${ARCHIVOS_URL_PUBLICA}/${clave}`.
  - `urlFirmada` = `urlPublica?exp=<unix>&firma=<hmac>`.
- `AlmacenServidorImagenes` (producción, pendiente P1):
  - Usa `fetch` con tiempo límite de 10 s y `Authorization: Bearer SERVIDOR_IMAGENES_TOKEN`.

**`GET /api/v1/archivos/*clave`** (solo con el driver local; en producción sirve el servidor de imágenes)

| Propósito | Acceso | Cabeceras |
|---|---|---|
| `foto_plato` | público | `Cache-Control: public, max-age=31536000, immutable` (la clave cambia si cambia la foto) |
| `comprobante_pago`, `adjunto_reclamacion` | exige `exp` y `firma` válidos | `Cache-Control: private, no-store` |

En todos los casos:
- `Content-Type: image/webp`
- `X-Content-Type-Options: nosniff`
- `Content-Disposition: inline; filename="<id>.webp"`

**Limpieza**
- Un trabajo diario (`limpieza.diaria`, 03:30 de Lima) borra los archivos `pendiente` de más de 24 h y los huérfanos.
- El mismo trabajo, en lotes de 5 000, borra también:
  - `eventos_outbox` procesados y `eventos_procesados` de más de 30 días;
  - `metricas_web` de más de 90 días;
  - `limites_frecuencia` vencidos;
  - las colas `instancia-<id>` de pg-boss sin señal en las últimas 24 h.
- Las SPEC 04 (sesiones e intentos) y 13 (notificaciones) agregan sus pasos.

### 6.9 Módulo `auditoria`

- `PrismaRegistroSeguridad`: solo inserta. Al rol de BD de la app se le revoca `UPDATE` y `DELETE` sobre `eventos_seguridad` (migración SQL en la SPEC 03).
- `PrismaRegistroAuditoria`: inserta dentro de la `tx` del caso de uso.
- Tipos de evento de seguridad:
  - `INGRESO_CORRECTO`
  - `INGRESO_FALLIDO`
  - `CUENTA_BLOQUEADA`
  - `CIERRE_SESION`
  - `REUSO_REFRESH`
  - `CONTRASENA_CAMBIADA`
  - `USUARIO_CREADO`
  - `ROL_CAMBIADO`
  - `USUARIO_DESACTIVADO`
  - `SESION_REVOCADA`
  - `CONSENTIMIENTO_REGISTRADO`
  - `FICHA_CLIENTE_CONSULTADA`
  - `CSRF_RECHAZADO`

### 6.10 Módulo `metricas`

**`POST /api/v1/metricas-web`**
- Decoradores: `@Publica()`, `@SinCsrf()`.
- Throttle: 60 por minuto por IP.
- Acepta `text/plain` y `application/json`. Las webs envían el `Blob` de `sendBeacon` como `text/plain;charset=UTF-8` a la ruta relativa `/api/v1/metricas-web` (mismo origen, `CEREBRO.md` §2).
- Cuerpo: `{ nombre: string ≤ 32, valor: number ≥ 0, id: string ≤ 128, calificacion?: "good"|"needs-improvement"|"poor", ruta: string ≤ 512 que empieza con "/" }`.
  - `nombre` fuera de `LCP|INP|CLS|FCP|TTFB` → se descarta con 204.
  - Sin `calificacion`, la calcula el servidor con los umbrales de la SPEC 18 §5.9.
  - `ruta` se normaliza en el servidor (UUID → `[id]`, `AM-\d+` → `[codigo]`) y se guarda recortada a 200.
- Origen de la web (`app`): sale de la cabecera `Origin`, que debe estar en `CORS_ORIGENES` y se mapea a `cliente`/`admin`.
- Responde `204`.

**Persistencia**
- Inserta en `metricas_web` por lotes: buffer en memoria que vacía cada 5 s o cada 100 filas con `createMany`.
- Retención: el trabajo diario borra las filas de más de 90 días.

**`GET /api/v1/admin/metricas-web/resumen?dias=1..90`** (por defecto 7)
- Solo `administrador`. La forma de la respuesta la fija la SPEC 18 §5.9.
- Devuelve el p75 por `app`, `ruta` y `nombre`, con `percentile_cont(0.75)` en `$queryRaw`.

## 7 · Rendimiento (guía)

| # | Punto | Dónde |
|---|---|---|
| 07 | Colas | `pg-boss` y outbox |
| 09 | Compresión | `@fastify/compress` |
| 10 | Caché | `Cache` en memoria con TTL e invalidación |
| 12 | Tiempos límite | Interceptor de 9 s (60 s en multipart), `statement_timeout` de 5 s por base y por rol, `pool_timeout=10` y `fetch` con `AbortSignal.timeout` |
| 18 | Trazas | OpenTelemetry y el interceptor de peticiones lentas |
| 25 | Pool | `connection_limit` |
| 30 | Métricas reales | `metricas_web` |

## 8 · Seguridad

- Sin PII en los eventos del outbox: los `datos` del evento solo aceptan ids, códigos, números y un texto corto no personal (motivo de rechazo ≤ 200). El tipo lo obliga y la revisión de código lo vigila.
- Las firmas de las URLs usan HMAC con `PII_CLAVE_HASH` y caducan.
- `eventos_seguridad` es de solo inserción.

## 9 · Uso en las webs

- **Métricas**:
  - `ambrosia-frontend/src/shared/infraestructura/metrics/beacon-metrics-reporter.ts:28`: `// TODO: definir con el backend el endpoint real de métricas …` → `NEXT_PUBLIC_URL_METRICAS=/api/v1/metricas-web` (ruta relativa, mismo origen por los `rewrites`) y `Blob` con tipo `text/plain;charset=UTF-8`. Se quita el TODO (SPEC 19).
  - `ambrosia-admin/src/shared/infraestructura/metrics/reportador-beacon.ts:20`: igual (SPEC 20).
- **Errores**: la forma de error ya coincide con `ErrorApiDto` de las dos webs, que ignoran los campos extra de RFC 9457. Las webs agregan `SERVICIO_NO_DISPONIBLE` y el resto de códigos de `CEREBRO.md` §6 que aún no conocen (SPEC 19 y 20).
- **Integración**: las dos webs llaman a `/api/v1/*` en su propio origen y `next.config.ts` lo reenvía con `rewrites` a `URL_BACKEND` (`CEREBRO.md` §2).

## 10 · Pruebas

**Unitarias**
- Objetos de valor: `Centimos`, `DiaLima`, `Hora` y `TextoSeguro`.
- `normalizarClave` ("Ají" = "aji"), redondeos y `sumarDiasHabiles` con feriados.
- `CifradorPii`: ida y vuelta, IV distinto en cada cifrado y error si se altera el texto cifrado.
- `CacheMemoria`:
  - TTL.
  - Deduplicación: 10 llamadas concurrentes = 1 carga.
  - Invalidación por prefijo.
  - LRU con `{ maximo: 3 }`: la cuarta clave desaloja la menos usada.
- Filtro de problemas: cada `ErrorDominio` produce su status, `codigo`, `campos` y `Content-Type`; un error de Postgres `57014` produce 503 `SERVICIO_NO_DISPONIBLE`.

**Integración (Testcontainers)**
- Outbox:
  - Un evento guardado en `tx` revertida no se publica.
  - Uno confirmado se publica una sola vez, aunque corran dos publicadores a la vez (`SKIP LOCKED`).
- Manejador idempotente: el mismo evento entregado dos veces se procesa una sola vez.
- `UnidadDeTrabajo` anidada: un error dentro de la `fn` interna revierte también lo escrito por la externa; sin transacción externa, abre una nueva.
- Archivos:
  - PNG válido → `listo` y `.webp` sin EXIF.
  - Un `.exe` renombrado a `.png` → 422.
  - Un archivo de 6 MB → 422.
- `eventos_seguridad`: un `UPDATE` desde el rol de la app falla.

**E2E**
- `POST /metricas-web`: 204 con origen permitido y 403 con otro; cuerpo `text/plain` sin `calificacion` y con `id` de 100 caracteres → 204.
- Una petición que tarda 10 s (doble lento) → 503 `SERVICIO_NO_DISPONIBLE` a los 9 s; la misma demora en `POST /pedidos` responde normal (límite de 60 s).
- `X-Forwarded-For: 203.0.113.9` desde `127.0.0.1` (en `PROXIES_CONFIABLES`) → `request.ip = 203.0.113.9`; la misma cabecera desde otra dirección se ignora.
- `GET /archivos/...` de comprobante:
  - Sin firma → 404.
  - Firma vencida → 404.
  - Firma válida → 200 con `nosniff`.
- Respuesta JSON > 1 KB con `Accept-Encoding: br` → `Content-Encoding: br`.

## 11 · Criterios de aceptación

1. `pnpm verificar` y las pruebas de integración y e2e en verde.
2. Un error lanzado desde cualquier caso de uso llega al cliente con el formato de `CEREBRO.md` §6.
3. Los logs no muestran `telefono`, `cookie` ni `authorization` (prueba con `pino` en memoria).
4. Con `OTEL_EXPORTER_OTLP_ENDPOINT` apuntando a un colector local (Jaeger en `docker compose --profile trazas`), una petición muestra los tramos HTTP → Prisma.

## 12 · Supuestos

- El throttler guarda en Postgres (`limites_frecuencia`), así que vale con varias instancias. El costo es un `INSERT … ON CONFLICT` por petición limitada; la SPEC 18 lo mide en la carga.
- Las fotos de platos son públicas porque se muestran en el menú. Comprobantes y adjuntos siempre van firmados.
