# SPEC 05 · Sesión de clientes con Google

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01, 02, 03, 04 · Cerebro: §2 (Autenticación del cliente, Sesión), §5 (rol `cliente`), §6, §7, §7.1

## 1 · Objetivo

Permitir que el cliente entre con su cuenta de Google:

- La web del cliente envía el ID token de Google Identity Services a `POST /sesion/google`.
- El backend lo verifica, da de alta o actualiza al cliente por su `google_sub` y abre una sesión.
- La sesión usa el mismo núcleo de tokens y cookies de la SPEC 04, con un refresh deslizante de 30 días y un tope absoluto de 90.
- `GET /sesion` y `DELETE /sesion` completan el contrato de `ambrosia-frontend/src/api/sesion.contrato.ts`.

## 2 · Alcance

**Entra**
- `POST /sesion/google`, `GET /sesion` y `DELETE /sesion`.
- Puerto `VerificadorGoogle` con el adaptador real (`google-auth-library`, tiempo límite de 5 s y caché de certificados).
- Adaptador `VerificadorGoogleFalso`, solo para `NODE_ENV=test`.
- Primer corte del módulo `clientes`: alta y actualización de la cuenta por `google_sub` y puerto público `CuentasClientes`.
- Parte `cliente` de `ValidadorTitular` (SPEC 04 §5.1), para que `POST /auth/refresh` funcione con clientes.
- Constante `DIAS_ABSOLUTOS_CLIENTE = 90`.

**No entra**
- Perfil, teléfono, datos iniciales y consentimientos: SPEC 09.
- Vista de clientes del admin: SPEC 16.
- Supresión o anonimización de la cuenta: se define en la SPEC 09 §5.1 (`DELETE /me`). Aquí solo se fija cómo se comporta el ingreso ante una cuenta anonimizada (§13).
- Botón de Google, `proxy.ts` y CSP de la web: SPEC 19.

## 3 · Modelo de datos

Tablas de la SPEC 03 que usa:

| Tabla | Uso | Columnas |
|---|---|---|
| `clientes` | Alta y actualización por `google_sub` (módulo `clientes`) | `id`, `google_sub`, `correo`, `nombre`, `nombre_clave`, `anonimizado_en`, `creado_en`, `actualizado_en` |
| `sesiones` | Sesión con `tipo_titular = 'cliente'` y `cliente_id` | todas, incluida `iniciada_en` (migración de la SPEC 04 §3.1) |
| `eventos_seguridad` | Ingresos y cierres | — |
| `eventos_outbox` | `clientes.cliente_registrado`, `autenticacion.sesiones_revocadas` | — |

No hace falta ninguna migración nueva. `clientes.google_sub` es único (índice `clientes (google_sub)`, SPEC 03 §6) y `sesiones (cliente_id, revocada_en)` ya existe.

## 4 · Dominio

### 4.1 · Módulo `autenticacion` (se amplía)

`domain/politicas.ts` agrega:

| Constante | Valor | Uso |
|---|---|---|
| `DIAS_ABSOLUTOS_CLIENTE` | `90` | `vencimientoInicial("cliente")` (SPEC 04 §4.4) |
| `TIEMPO_LIMITE_GOOGLE_MS` | `5000` | Adaptador real de `VerificadorGoogle` |
| `EMISORES_GOOGLE` | `["accounts.google.com", "https://accounts.google.com"]` | Validación del claim `iss` |

**Vencimiento del cliente** (`vencimientos.ts`, ya definido en la SPEC 04):
- Al ingresar:
  - `expiraEn = ahora + REFRESH_CLIENTE_DIAS` (30 días por defecto).
  - `expiraAbsolutoEn = ahora + 90 días`.
- Al rotar: `expiraEn = min(ahora + REFRESH_CLIENTE_DIAS, expiraAbsolutoEn)`.
- `SesionDto.expiraEn` es siempre el `expira_en` de la fila vigente, es decir, la expiración del refresh.

**Por qué 30 días deslizantes con tope de 90**
- El cliente pide almuerzo casi todos los días desde el celular. Volver a pasar por Google cada semana (el mock usa 7 días fijos) es fricción sin beneficio: mientras use la app al menos una vez al mes, sigue dentro.
- El tope de 90 días limita la vida de un refresh robado y obliga a revalidar con Google cada trimestre. Si la cuenta de Google se suspendió o cambió de correo, se refleja. Es una medida de seguridad razonable para datos de salud (Ley N.° 29733, art. 9 y su reglamento).
- El robo dentro de ese plazo lo cubren el acceso de 15 min, la rotación con detección de reuso y la revocación por familia (SPEC 04).

**Objeto de valor `IdentidadGoogle`** (`domain/value-objects/identidad-google.vo.ts`):

```ts
export interface IdentidadGoogle {
  sub: string;
  correo: string;
  nombre: string;
  correoVerificado: boolean;
}
```

**Errores**

| Clase | `codigo` | HTTP | Mensaje |
|---|---|---|---|
| `CredencialGoogleInvalida` | `CREDENCIALES_INVALIDAS` | 401 | "No pudimos verificar tu cuenta de Google. Inténtalo de nuevo." |
| `CorreoGoogleNoVerificado` | `CREDENCIALES_INVALIDAS` | 401 | "Tu correo de Google no está verificado." |
| `CuentaNoDisponible` | `CREDENCIALES_INVALIDAS` | 401 | "Esta cuenta ya no está disponible." |
| `GoogleNoDisponible` | `SERVICIO_NO_DISPONIBLE` | 503 | "No pudimos conectar con Google. Inténtalo de nuevo en unos segundos." |

**Por qué `CREDENCIALES_INVALIDAS` y no `NO_AUTENTICADO`**: `NO_AUTENTICADO` es el único 401 que hace que las webs cierren la sesión y emitan el aviso global. Un ID token rechazado no es una sesión que se cae: es una credencial mala en la pantalla de ingreso, como en `POST /admin/sesion`.

**Cerebro**: `CEREBRO.md` §6 (SPEC 01) ya dice que `CREDENCIALES_INVALIDAS` se usa en `POST /admin/sesion` y `POST /sesion/google`, y define `SERVICIO_NO_DISPONIBLE` (503) para Google caído.

### 4.2 · Módulo `clientes` (se crea)

```
src/modules/clientes/
  domain/
    value-objects/nombre-cliente.vo.ts
    value-objects/correo-cliente.vo.ts
    events/cliente-registrado.event.ts
  application/
    ports/repositorio-cuentas-clientes.port.ts
    public/cuentas-clientes.ts
  infrastructure/
    persistence/prisma-cuentas-clientes.repository.ts
    clientes.module.ts
```

**Objetos de valor**

| Objeto | Regla |
|---|---|
| `NombreCliente.desdeGoogle(nombre, correo)` | Quita `<`, `>` y caracteres de control. Colapsa espacios, recorta y corta a 120. Si queda vacío, usa la parte local del correo. `clave = normalizarClave(nombre)` (SPEC 02) |
| `CorreoCliente` | `trim` + minúsculas, formato de correo, máximo 254 |

**Evento de outbox** `clientes.cliente_registrado` con `datos: { clienteId }`. Solo se emite en el alta. Lo podrá consumir `notificaciones` (SPEC 13) para la notificación de bienvenida, fuera de la petición.

**Puerto público** (`application/public/cuentas-clientes.ts`):

```ts
export const CUENTAS_CLIENTES = Symbol("CUENTAS_CLIENTES");

export interface CuentaClientePublica {
  id: string;
  nombre: string;
  correo: string;
}

export interface CuentasClientes {
  registrarDesdeGoogle(
    identidad: { sub: string; correo: string; nombre: string },
    tx: ContextoTransaccion,
  ): Promise<{ cuenta: CuentaClientePublica; nueva: boolean; anonimizada: boolean }>;
  obtenerCuentaActiva(id: string): Promise<CuentaClientePublica | null>;
}
```

- `registrarDesdeGoogle` es una escritura idempotente (upsert por `google_sub`) que participa en la transacción del llamador. Es un puerto de comando (`CEREBRO.md` §3.1) y figura en la SPEC 02 §5.1.
- `obtenerCuentaActiva` devuelve `null` si el cliente no existe o tiene `anonimizado_en`.

## 5 · Casos de uso

### 5.1 · Puertos nuevos (`autenticacion/application/ports/`)

| Puerto | Símbolo | Métodos |
|---|---|---|
| `VerificadorGoogle` | `VERIFICADOR_GOOGLE` | `verificar(credencial: string): Promise<IdentidadGoogle>`. Lanza `CredencialGoogleInvalida` o `GoogleNoDisponible` |

Reutiliza de la SPEC 04: `EmisorTokens`, `RepositorioSesiones`, `GeneradorTokenOpaco`, `VerificadorSesion`, `ValidadorTitular`, `Reloj`, `GeneradorId`, `UnidadDeTrabajo`, `Outbox` y `RegistroSeguridad`. Del módulo `clientes` usa `CuentasClientes`.

### 5.2 · Tabla

| Caso de uso | Entrada | Pasos | Eventos | Errores |
|---|---|---|---|---|
| `IniciarSesionGoogleUseCase` | `{ credencialGoogle, ip, agente }` | §5.3 | `INGRESO_CORRECTO`, `INGRESO_FALLIDO`; outbox `clientes.cliente_registrado` (solo alta) | 401 `CREDENCIALES_INVALIDAS`, 503 `SERVICIO_NO_DISPONIBLE` |
| `ObtenerSesionClienteUseCase` | `actor` | 1. `cuenta = CuentasClientes.obtenerCuentaActiva(actor.id)`. Si es `null` → `SesionNoValida`. 2. `f = RepositorioSesiones.expiracionDeFamilia(actor.sesionId, ahora)`. Si es `null` → `SesionNoValida`. 3. Devuelve `{ usuario: { id, nombre, correo, proveedor: "google" }, iniciadaEn: f.iniciadaEn, expiraEn: f.expiraEn }` | — | 401 `NO_AUTENTICADO` |
| `CerrarSesionUseCase` | Reutiliza el de la SPEC 04 sin cambios | — | `CIERRE_SESION` | ninguno (204) |
| `RefrescarSesionUseCase` | Reutiliza el de la SPEC 04. Con titular `cliente`, `ValidadorTitular` consulta `CuentasClientes.obtenerCuentaActiva` y el vencimiento es deslizante | — | — | 401 `NO_AUTENTICADO` |

### 5.3 · `IniciarSesionGoogleUseCase`

1. `identidad = VerificadorGoogle.verificar(credencialGoogle)`.
   - Si lanza `CredencialGoogleInvalida` → evento `INGRESO_FALLIDO` con `{ tipo: "cliente", motivo: "token_invalido" }` y relanza.
   - Si lanza `GoogleNoDisponible` → evento `INGRESO_FALLIDO` con `{ tipo: "cliente", motivo: "google_no_disponible" }` y relanza.
2. Si `!identidad.correoVerificado` → evento `INGRESO_FALLIDO` con `{ tipo: "cliente", motivo: "correo_no_verificado" }` y lanza `CorreoGoogleNoVerificado`.
3. En una transacción (`UnidadDeTrabajo`):
   1. `{ cuenta, nueva, anonimizada } = CuentasClientes.registrarDesdeGoogle({ sub, correo, nombre }, tx)`.
   2. Si `anonimizada` → se revierte la transacción y se lanza `CuentaNoDisponible` (§13).
   3. Si `nueva` → `Outbox.agregar([clientes.cliente_registrado])`. Lo hace el adaptador de `CuentasClientes` dentro de la misma `tx`.
   4. `{ token, hash } = GeneradorTokenOpaco.generar()`.
   5. `Sesion.iniciar` con:
      - `id = familiaId = GeneradorId.siguiente()`;
      - titular `{ tipo: "cliente", id: cuenta.id }`;
      - `expiraEn = ahora + REFRESH_CLIENTE_DIAS` y `expiraAbsolutoEn = ahora + 90 días`;
      - `ip` y `agente`.
   6. `RepositorioSesiones.crear(sesion, tx)`.
4. `tokenAcceso = EmisorTokens.firmarAcceso({ sub: cuenta.id, rol: "cliente", sid: familiaId, tipo: "cliente" })`.
5. Evento `INGRESO_CORRECTO` con `usuarioId = cuenta.id` y `datos: { tipo: "cliente", nuevo: nueva }`.
6. Devuelve:
   - `{ tokenAcceso, tokenRefresh: token, expiraRefresh: expiraEn }`;
   - `SesionDto`: `{ usuario: { id, nombre, correo, proveedor: "google" }, iniciadaEn: ahora, expiraEn }`.

Un ingreso nuevo no cierra las sesiones de otros dispositivos del mismo cliente: cada ingreso es una familia propia.

## 6 · Endpoints

Prefijo `/api/v1`.

| Método | Ruta | Roles | Entrada | Salida | Throttle |
|---|---|---|---|---|---|
| `POST` | `/sesion/google` | `@Publica()` (CSRF: solo `Origin` si no hay cookies de sesión, SPEC 04 §7.5) | `IniciarSesionGoogleDto` | `200 SesionDto` + `Set-Cookie` (`__Host-at`, `__Host-rt`, `csrf_token`) + cabecera `X-CSRF-Token` | 5/min por IP |
| `GET` | `/sesion` | `cliente` | — | `200 SesionDto` + cabecera `X-CSRF-Token` | general |
| `DELETE` | `/sesion` | `@Publica()` `@SesionOpcional()` | cookies | `204` + cookies borradas | general |
| `POST` | `/auth/refresh` | SPEC 04 | — | SPEC 04 | 5/min por IP |

### 6.1 · DTO (idénticos a `ambrosia-frontend/src/api/sesion.contrato.ts`)

```ts
export class IniciarSesionGoogleDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @Length(1, 4096)
  credencialGoogle!: string;
}

export interface UsuarioSesionClienteDto {
  id: string;
  nombre: string;
  correo: string;
  proveedor: "google";
}

export interface SesionClienteDto {
  usuario: UsuarioSesionClienteDto;
  iniciadaEn: string;
  expiraEn: string;
}
```

| Campo | Tipo y límites |
|---|---|
| `credencialGoogle` | `trim`, 1–4096 caracteres (`LONGITUD_MAXIMA_CREDENCIAL_GOOGLE`) |
| `usuario.id` | `^[a-z0-9-]{1,64}$` (UUID v7 en minúsculas) |
| `usuario.nombre` | `trim`, 1–120 |
| `usuario.correo` | correo ≤ 254 |
| `usuario.proveedor` | literal `"google"` |
| `iniciadaEn` | ISO 8601 con zona: `sesiones.iniciada_en` de la familia |
| `expiraEn` | ISO 8601 con zona: `sesiones.expira_en` de la fila vigente (expiración del refresh) |

Ejemplo de `200` de `POST /sesion/google` (cliente demo, reloj `2026-11-27T15:00:00.000Z`):

```json
{
  "usuario": {
    "id": "019372a4-0000-7000-8000-00000000ca01",
    "nombre": "Carlos Ramírez",
    "correo": "carlos.ramirez@gmail.com",
    "proveedor": "google"
  },
  "iniciadaEn": "2026-11-27T15:00:00.000Z",
  "expiraEn": "2026-12-27T15:00:00.000Z"
}
```

### 6.2 · Errores por endpoint

**`POST /sesion/google`**

| Caso | Respuesta |
|---|---|
| `Origin` ausente o no permitido | 403 `CSRF_INVALIDO` |
| Cuerpo inválido (falta, vacío o > 4096) | 422 `VALIDACION` con `campos.credencialGoogle` |
| Firma, `aud`, `iss`, `exp` o formato inválidos | 401 `CREDENCIALES_INVALIDAS` "No pudimos verificar tu cuenta de Google. Inténtalo de nuevo." |
| `email_verified` distinto de `true` | 401 `CREDENCIALES_INVALIDAS` "Tu correo de Google no está verificado." |
| Cuenta anonimizada | 401 `CREDENCIALES_INVALIDAS` "Esta cuenta ya no está disponible." |
| Google no responde en 5 s o falla la red | 503 `SERVICIO_NO_DISPONIBLE` "No pudimos conectar con Google. Inténtalo de nuevo en unos segundos." |
| Más de 5 por minuto por IP | 429 `DEMASIADOS_INTENTOS` |

**`GET /sesion`**

| Caso | Respuesta |
|---|---|
| Sin cookies | 401 `NO_AUTENTICADO` "No hay una sesión activa." (mismo texto que el mock) |
| Acceso vencido con refresh | 401 `TOKEN_VENCIDO` |
| Familia revocada o cuenta anonimizada | 401 `NO_AUTENTICADO` |
| Token del equipo | 403 `SIN_PERMISO` |

**`DELETE /sesion`**

| Caso | Respuesta |
|---|---|
| Siempre | 204 |
| Con cookies de sesión y CSRF inválido | 403 `CSRF_INVALIDO` |

## 7 · Infraestructura

### 7.1 · `VerificadorGoogleAuthLibrary` (`autenticacion/infrastructure/adapters/verificador-google-auth-library.ts`)

Mantiene una sola instancia de `OAuth2Client` por proceso:

```ts
const clienteGoogle = new OAuth2Client({ clientId: env.GOOGLE_CLIENT_ID });
```

`google-auth-library` guarda en esa instancia los certificados públicos de Google y respeta el `Cache-Control` de la respuesta (normalmente unas 6 h). Con la caché caliente, la verificación es local y no toca la red.

**Caché de certificados**
- En `onModuleInit` se llama `clienteGoogle.getFederatedSignonCertsAsync()` con el mismo tiempo límite, sin bloquear el arranque.
- Si falla, solo se registra un `warn`: la primera petición los vuelve a pedir.

**`verificar(credencial)`**
1. Si la credencial no tiene la forma de un JWT (tres segmentos base64url separados por `.`) → `CredencialGoogleInvalida`, sin llamar a la librería.
2. Ejecuta `clienteGoogle.verifyIdToken({ idToken: credencial, audience: env.GOOGLE_CLIENT_ID })` dentro de `conTiempoLimite(promesa, TIEMPO_LIMITE_GOOGLE_MS)`. Es un `Promise.race` con un temporizador que se limpia al terminar y vive en `src/shared/infrastructure/http/tiempo-limite.ts`.
3. Si se agota el tiempo, o hay un error de red (`GaxiosError` sin `response`, `ECONNRESET`, `ETIMEDOUT`) → `GoogleNoDisponible`. Cualquier otro error de la librería (firma, `aud`, `exp`, formato) → `CredencialGoogleInvalida`.
4. `payload = ticket.getPayload()`. Comprueba además, de forma explícita:
   - `payload.iss` está en `EMISORES_GOOGLE`;
   - `payload.aud === env.GOOGLE_CLIENT_ID`;
   - `payload.sub` es un texto de 1–255 caracteres;
   - `payload.email` existe.

   Si algo falla → `CredencialGoogleInvalida`.
5. Devuelve:
   - `sub: payload.sub`;
   - `correo: payload.email.trim().toLowerCase()`;
   - `nombre: payload.name ?? [payload.given_name, payload.family_name].filter(Boolean).join(" ")`;
   - `correoVerificado: payload.email_verified === true`.

`verifyIdToken` compara `exp` con el reloj del sistema, no con el puerto `Reloj`. Es la única excepción permitida, porque la validez la decide Google. Las pruebas usan el adaptador falso.

No se sigue ninguna redirección. La URL de certificados es la que trae la librería, y el `Agent` HTTP de la librería no se cambia.

### 7.2 · `VerificadorGoogleFalso` (`autenticacion/infrastructure/adapters/verificador-google-falso.ts`)

Solo existe para las pruebas e2e. **Nunca se activa fuera de `NODE_ENV=test`.**

**Tres barreras**
1. La fábrica del módulo elige el adaptador así:

   ```ts
   {
     provide: VERIFICADOR_GOOGLE,
     inject: [ConfigService],
     useFactory: (config: ConfigService<Entorno, true>) =>
       config.get("NODE_ENV", { infer: true }) === "test"
         ? new VerificadorGoogleFalso(config.get("NODE_ENV", { infer: true }))
         : new VerificadorGoogleAuthLibrary(config.get("GOOGLE_CLIENT_ID", { infer: true })),
   }
   ```
2. El constructor de `VerificadorGoogleFalso` lanza `Error("VerificadorGoogleFalso solo se permite con NODE_ENV=test")` si recibe otro valor.
3. El esquema de entorno (SPEC 01) exige `GOOGLE_CLIENT_ID` no vacío cuando `NODE_ENV` es `production` o `development`.

Además, una prueba e2e arranca la app con `NODE_ENV=production` (y las demás variables válidas) y comprueba que `"demo-carlos"` responde 401.

**Tabla de credenciales del falso**

| Credencial | Resultado |
|---|---|
| `demo-carlos` | `{ sub: "demo-carlos", correo: "carlos.ramirez@gmail.com", nombre: "Carlos Ramírez", correoVerificado: true }`. Coincide con el `google_sub` de la semilla demo (SPEC 03 §7.2) |
| `demo-sin-verificar` | `{ sub: "demo-sin-verificar", correo: "sin.verificar@example.com", nombre: "Sin Verificar", correoVerificado: false }` |
| `demo-google-caido` | Lanza `GoogleNoDisponible` |
| `demo-<resto>` (`^demo-[a-z0-9-]{1,40}$`) | `{ sub: credencial, correo: "<resto>@example.com", nombre: "Cliente <resto>", correoVerificado: true }`. Sirve para crear clientes nuevos en las pruebas |
| Cualquier otra | Lanza `CredencialGoogleInvalida` |

### 7.3 · `PrismaCuentasClientesRepository` (módulo `clientes`)

**`registrarDesdeGoogle({ sub, correo, nombre }, tx)`**
1. `nombreVo = NombreCliente.desdeGoogle(nombre, correo)` y `correoVo = CorreoCliente.crear(correo)`.
2. Busca la cuenta:

   ```ts
   const existente = await tx.cliente.findUnique({
     where: { googleSub: sub },
     select: { id: true, anonimizadoEn: true },
   });
   ```
3. Si existe y `anonimizadoEn !== null` → devuelve `{ anonimizada: true }` sin escribir.
4. Si existe → actualiza los datos de Google, que es la fuente de verdad del nombre y el correo (la web no permite editarlos):

   ```ts
   const fila = await tx.cliente.update({
     where: { id: existente.id },
     data: { correo: correoVo.valor, nombre: nombreVo.valor, nombreClave: nombreVo.clave },
     select: { id: true, nombre: true, correo: true },
   });
   ```

   Si no cambió nada, se salta el `update` para no mover `actualizado_en`.
5. Si no existe → `tx.cliente.create({ data: { id: generadorId.siguiente(), googleSub: sub, correo, nombre, nombreClave }, select: { id: true, nombre: true, correo: true } })` y `Outbox.agregar([clientes.cliente_registrado])` en la misma `tx`.
   - Si el `create` falla con `P2002` en `google_sub` (dos primeros ingresos simultáneos), se repite una vez desde el paso 2. Para eso el adaptador usa un `SAVEPOINT` (`tx.$executeRaw` de `SAVEPOINT alta_cliente` y `ROLLBACK TO SAVEPOINT alta_cliente`).

**`obtenerCuentaActiva(id)`**:

```ts
prisma.cliente.findFirst({
  where: { id, anonimizadoEn: null },
  select: { id: true, nombre: true, correo: true },
});
```

Usa la PK.

### 7.4 · Parte `cliente` de `ValidadorTitular`

`rolVigente({ tipo: "cliente", id })` → `(await cuentasClientes.obtenerCuentaActiva(id)) ? "cliente" : null`.

`AutenticacionModule` importa `ClientesModule` para recibir `CUENTAS_CLIENTES`. La regla de fronteras lo permite porque solo se importa `modules/clientes/application/public/**`.

### 7.5 · Controlador (`autenticacion/infrastructure/http/sesion-cliente.controller.ts`)

- `POST /sesion/google`:
  1. Llama al caso de uso.
  2. `escribirCookiesSesion` (SPEC 04 §7.7).
  3. Cabecera `X-CSRF-Token`.
  4. `aSesionClienteDto`.
- `GET /sesion` → `aSesionClienteDto`. Si la petición no traía `csrf_token`, emite uno nuevo.
- `DELETE /sesion` → `CerrarSesionUseCase` y `borrarCookiesSesion`, con `@HttpCode(204)`.

**Presentador** (`sesion-cliente.presenter.ts`): convierte las fechas con `toISOString()`.

### 7.6 · Módulos Nest

- **`ClientesModule`**:
  - Proveedores: `CUENTAS_CLIENTES` (`useFactory` con `PrismaService`, `GENERADOR_ID` y `OUTBOX`).
  - Exporta `CUENTAS_CLIENTES`.
- **`AutenticacionModule`**:
  - Importa `ClientesModule`.
  - Agrega `VERIFICADOR_GOOGLE`, `IniciarSesionGoogleUseCase`, `ObtenerSesionClienteUseCase` y `SesionClienteController`.

## 8 · Rendimiento

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 12 | Tiempo límite con plan B | 5 s hacia Google. El plan B es la caché de certificados: con la caché caliente no hay llamada de red y la caída de Google solo afecta si además vencieron los certificados. Error claro (503) en lugar de una petición colgada | Prueba unitaria con un `OAuth2Client` falso que tarda 6 s → `GoogleNoDisponible` a los 5 s (temporizadores falsos de Jest). Prueba de integración: dos verificaciones seguidas hacen una sola descarga de certificados (interceptor de `gaxios` contado) |
| 10 | Caché | Certificados de Google en memoria con el TTL de su `Cache-Control`. Caché de sesión de 30 s (SPEC 04) | Mismas pruebas |
| 17 | Índices | `clientes (google_sub)` único para el upsert; `sesiones (cliente_id, revocada_en)` para revocar | `EXPLAIN (ANALYZE, BUFFERS)` en la SPEC 18: `Index Scan using clientes_google_sub_key` |
| 24 | Columnas necesarias | `select` de `id`, `nombre` y `correo`; nunca teléfono, alergias ni datos de salud en la sesión | Revisión y prueba del presentador |
| 07 | Colas | La bienvenida (si la SPEC 13 la implementa) sale del evento de outbox `clientes.cliente_registrado`, fuera de la petición | La petición no espera ningún trabajo |
| 18 | Trazas | Span `autenticacion.verificar_google` con el atributo `google.cache_certificados` (`hit` o `miss`) | Visible en Jaeger |

## 9 · Seguridad

- **Verificación del ID token**: firma con los certificados de Google, `aud === GOOGLE_CLIENT_ID`, `iss` en `accounts.google.com` o `https://accounts.google.com`, `exp` vigente y `email_verified === true`. La web nunca decide quién es el usuario.
- **El token de Google no se guarda** ni se registra. `credencialGoogle` está en el `redact` de Pino (CEREBRO §7).
- **Roles**: `GET /sesion` solo `cliente`. Un token del equipo recibe 403 y un token de cliente en `/admin/**` también.
- **Anti-IDOR**: ningún endpoint recibe un id; todo sale de `actor.id`.
- **CSRF**:
  - El login de Google solo verifica `Origin`, porque no hay cookies de sesión todavía.
  - `DELETE /sesion` con sesión exige el doble envío.
  - `SameSite=Strict` en las tres cookies.
- **Fuerza bruta**: 5/min por IP en `/sesion/google`. Un ID token válido no se puede adivinar, así que no hay bloqueo por cuenta.
- **PII** (Ley N.° 29733):
  - Solo se guardan `google_sub`, correo y nombre, necesarios para el servicio.
  - Ni el correo ni el nombre van a `eventos_seguridad` ni al outbox, solo `clienteId`.
- **Adaptador falso**: tres barreras (§7.2) y una prueba con `NODE_ENV=production`.

## 10 · Uso en las webs

La conexión real se hace en la SPEC 19. Aquí solo se mapea.

| Endpoint | Archivo de `ambrosia-frontend` que lo consume | `// TODO:` que se resuelve |
|---|---|---|
| `POST /sesion/google`, `GET /sesion`, `DELETE /sesion` | Nuevo `src/modulos/autenticacion/infraestructura/http/proveedor-sesion-http.ts` (mismo `mappers/mapeador-sesion.ts`) | `src/modulos/autenticacion/infraestructura/fabrica-proveedor-sesion.ts:6` "devolver crearProveedorSesionHttp() (POST/GET/DELETE /sesion con cookie HttpOnly) cuando USAR_MOCKS sea false (SPEC 16)." |
| `POST /sesion/google` | La credencial sale de Google Identity Services | `src/modulos/autenticacion/infraestructura/mocks/proveedor-sesion-mock.ts:11` "en la SPEC 16 la credencial será el ID token de Google Identity Services." |
| `POST /sesion/google` | Desaparece con `src/mock-server/` | `src/mock-server/handlers/sesion.ts:27` "el backend verificará el ID token de Google y emitirá una cookie HttpOnly (SPEC 16)." |
| `POST /auth/refresh` y `X-CSRF-Token` | `src/shared/infraestructura/http/http-client.ts` | `src/shared/infraestructura/http/http-client.ts:77` (lo describe la SPEC 04 §10.2) |

Cambios que la SPEC 19 hace en el contrato y en la web por esta spec:
- **Puerto `ProveedorSesion`** (`src/modulos/autenticacion/dominio/proveedor-sesion.ts`): `iniciarConGoogle()` no recibe parámetros. Con el backend real, el ID token llega del callback del botón de Google Identity Services. Se cambia a `iniciarConGoogle(credencialGoogle: string)` (decidido). El botón usa el script oficial con `next/script` y `strategy="lazyOnload"`, sin dependencia nueva.
- **`src/api/error-api.ts`**: agregar a `ESTADOS_ERROR_API`:
  - `CREDENCIALES_INVALIDAS: 401`
  - `TOKEN_VENCIDO: 401`
  - `SIN_PERMISO: 403`
  - `CSRF_INVALIDO: 403`
  - `DEMASIADOS_INTENTOS: 429`
  - `ARCHIVO_INVALIDO: 422`
  - `SERVICIO_NO_DISPONIBLE: 503`

  La pantalla de ingreso muestra el `mensaje` de `CREDENCIALES_INVALIDAS` y de `SERVICIO_NO_DISPONIBLE` sin cerrar la sesión.
- **Duración**: el mock usa `DURACION_SESION_MS` de 7 días fijos. El backend da 30 días deslizantes con un tope de 90, y `expiraEn` se mueve en cada refresh. La web no debe programar un cierre local con `expiraEn`: la verdad es `GET /sesion`.
- **CSP y GIS**: `https://accounts.google.com/gsi/client` en `script-src`, y `https://accounts.google.com` en `frame-src` y `connect-src` (SPEC 19). La API va por el mismo origen (`rewrites`, `CEREBRO.md` §2), así que para ella basta `connect-src 'self'`. `NEXT_PUBLIC_GOOGLE_CLIENT_ID` igual a `GOOGLE_CLIENT_ID` del backend; es público, no es un secreto.
- **SameSite**: la documentación vieja de la web pedía `SameSite=Lax`. Queda `Strict` (CEREBRO §2). Funciona porque GIS entrega la credencial por callback de JavaScript y la web la envía con `fetch`, no por redirección desde Google.

## 11 · Pruebas

Reloj fijo: `RelojFijo("2026-11-27T15:00:00.000Z")`. `.env.test`: `NODE_ENV=test`, `REFRESH_CLIENTE_DIAS=30`, `JWT_ACCESO_SEGUNDOS=900`.

### 11.1 · Unitarias

**Vencimientos del cliente**
- Ingreso → `expiraEn = 2026-12-27T15:00:00.000Z` y `expiraAbsolutoEn = 2027-02-25T15:00:00.000Z`.
- Rotar el `2026-12-26T15:00:00.000Z` (día 29) → `2027-01-25T15:00:00.000Z`.
- Rotar el `2027-02-10T15:00:00.000Z` → `2027-02-25T15:00:00.000Z` (tope).

**`NombreCliente.desdeGoogle`**
- `"  Carlos   Ramírez "` → `"Carlos Ramírez"` con clave `"carlos ramirez"`.
- `"<b>Ana</b>"` → `"bAna/b"`.
- `""` con `"maria.p@gmail.com"` → `"maria.p"`.
- 150 caracteres → 120.

**`VerificadorGoogleAuthLibrary`** con `OAuth2Client` simulado
- `iss: "evil.com"` → `CredencialGoogleInvalida`.
- `aud` distinta → `CredencialGoogleInvalida`.
- `email_verified: false` → `correoVerificado: false`.
- `"abc"` (sin forma de JWT) → `CredencialGoogleInvalida` sin llamar a `verifyIdToken`.
- Una promesa que tarda 6 s → `GoogleNoDisponible` a los 5 000 ms.
- `GaxiosError` sin `response` → `GoogleNoDisponible`.

**`VerificadorGoogleFalso`**
- `new VerificadorGoogleFalso("production")` lanza error.
- `"demo-carlos"` → `sub "demo-carlos"`.
- `"cualquier-cosa"` → `CredencialGoogleInvalida`.

**`IniciarSesionGoogleUseCase`** con fakes
- Cuenta nueva → `nueva: true`, un evento de outbox `clientes.cliente_registrado` y una sesión con `tipoTitular "cliente"`.
- Cuenta existente → sin evento de outbox.
- Cuenta anonimizada → `CuentaNoDisponible` y ninguna sesión creada.
- Correo no verificado → `CorreoGoogleNoVerificado` e `INGRESO_FALLIDO` con motivo `correo_no_verificado`.

### 11.2 · Integración (Testcontainers)

- `registrarDesdeGoogle`:
  - Dos llamadas concurrentes con el mismo `sub` nuevo → una sola fila en `clientes` y un solo evento `clientes.cliente_registrado`.
  - Una segunda llamada con otro nombre → `nombre` y `nombre_clave` actualizados.
  - La misma llamada sin cambios → `actualizado_en` no cambia.
- `obtenerCuentaActiva` de un cliente con `anonimizado_en` → `null`.

### 11.3 · E2E (`test/e2e/autenticacion/sesion-cliente.e2e-spec.ts`, semilla demo, `Origin: http://localhost:3004`)

1. `POST /sesion/google` con `{ credencialGoogle: "demo-carlos" }`:
   - Responde 200 con el JSON de §6.1 (id de Carlos de la semilla, `iniciadaEn = 2026-11-27T15:00:00.000Z`, `expiraEn = 2026-12-27T15:00:00.000Z`).
   - Trae tres `Set-Cookie` y la cabecera `X-CSRF-Token`.
   - `clientes` sigue con un solo `google_sub = "demo-carlos"`.
2. `POST /sesion/google` con `{ credencialGoogle: "demo-ana-nueva" }`:
   - Responde 200 con `usuario.nombre = "Cliente ana-nueva"` y `usuario.correo = "ana-nueva@example.com"`.
   - Hay una fila nueva en `clientes` y un evento `clientes.cliente_registrado` en `eventos_outbox`.
3. Errores de `POST /sesion/google`:
   - `{ credencialGoogle: "" }` → 422 con `campos.credencialGoogle`.
   - 4 097 caracteres → 422.
   - `"token-falso"` → 401 `CREDENCIALES_INVALIDAS` "No pudimos verificar tu cuenta de Google. Inténtalo de nuevo.".
   - `"demo-sin-verificar"` → 401 "Tu correo de Google no está verificado.".
   - `"demo-google-caido"` → 503 `SERVICIO_NO_DISPONIBLE`.
4. `GET /sesion` con las cookies del punto 1 → 200 con el mismo `SesionDto`.
5. **Deslizamiento**:
   - Reloj en `2026-12-26T15:00:00.000Z`: `GET /sesion` → 401 `TOKEN_VENCIDO`.
   - `POST /auth/refresh` → 204.
   - `GET /sesion` → 200 con `expiraEn = 2027-01-25T15:00:00.000Z` e `iniciadaEn = 2026-11-27T15:00:00.000Z` (no cambia).
6. **Inactividad**: sesión nueva el día 0 sin uso; reloj en `2026-12-27T15:00:01.000Z` → `POST /auth/refresh` 401 `NO_AUTENTICADO` y cookies borradas.
7. **Tope de 90 días**: refrescando cada 20 días desde el día 0, el refresh del `2027-02-25T15:00:01.000Z` responde 401. El anterior, del `2027-02-14T15:00:00.000Z`, dejó `expiraEn = 2027-02-25T15:00:00.000Z`.
8. **Reuso** (igual que la SPEC 04 con un cliente): familia revocada y `REUSO_REFRESH` con `usuario_id` del cliente.
9. `DELETE /sesion` con cookies y `X-CSRF-Token` → 204. `GET /sesion` → 401 `NO_AUTENTICADO`. `DELETE /sesion` sin cookies → 204.
10. **Roles cruzados**:
    - Cookies de Carlos en `GET /admin/sesion` → 403 `SIN_PERMISO`.
    - Cookies de Ana Castillo (SPEC 04) en `GET /sesion` → 403 `SIN_PERMISO`.
11. **Cuenta anonimizada**: con `UPDATE clientes SET anonimizado_en = now()` sobre Carlos:
    - El acceso vigente sigue hasta que la caché de sesión expira (30 s) o hasta el siguiente refresh.
    - `POST /auth/refresh` → 401 `NO_AUTENTICADO` (titular inválido).
    - `POST /sesion/google` con `demo-carlos` → 401 "Esta cuenta ya no está disponible.".
12. **Throttle**: 6 `POST /sesion/google` en un minuto desde la misma IP → la 6.ª da 429.
13. **Producción**: la app arrancada con `NODE_ENV=production` y `GOOGLE_CLIENT_ID=prueba.apps.googleusercontent.com` usa `VerificadorGoogleAuthLibrary`. `"demo-carlos"` → 401 `CREDENCIALES_INVALIDAS`.

## 12 · Criterios de aceptación

1. `pnpm verificar`, `pnpm test:integracion` y `pnpm test:e2e` en verde. Cobertura ≥ 90 % en `domain` y `application` de `autenticacion` y `clientes`.
2. `POST /api/v1/sesion/google` con un ID token real de Google (prueba manual con el `GOOGLE_CLIENT_ID` de desarrollo) responde 200 con `SesionDto` válido para `esquemaSesionDto` de la web y deja las tres cookies.
3. Un token con otra `aud`, vencido, con `email_verified: false` o con firma alterada responde 401 `CREDENCIALES_INVALIDAS` y nunca crea un cliente.
4. Si Google no responde, la petición termina en ≤ 5 s con 503.
5. El primer ingreso crea exactamente una fila en `clientes`. Los siguientes la actualizan sin duplicar, aunque lleguen a la vez.
6. `expiraEn` avanza 30 días con cada refresh y nunca pasa de 90 días desde `iniciadaEn`.
7. `VerificadorGoogleFalso` solo responde con `NODE_ENV=test`. Con cualquier otro valor la app usa el verificador real (prueba e2e 13).
8. `CuentasClientes` figura en la SPEC 02 §5.1 y los códigos usados (`CREDENCIALES_INVALIDAS` en `/sesion/google`, `SERVICIO_NO_DISPONIBLE`) existen en `CEREBRO.md` §6.

## 13 · Supuestos y pendientes

- **Cuenta anonimizada**: la supresión (descrita en la SPEC 09 §13, sin endpoint en v1) reemplaza `google_sub` por `anonimo:<id>` al anonimizar. Así, si la persona vuelve con la misma cuenta de Google, se crea un cliente nuevo y limpio. Mientras eso no exista, una cuenta con `anonimizado_en` y el mismo `google_sub` responde 401 "Esta cuenta ya no está disponible.".
- **Sin `nonce`**: GIS permite enviar un `nonce` para atar el ID token a la página. No se exige en v1, porque el token ya está atado al `client_id` y dura 1 h. Se puede agregar en la SPEC 19 (la web genera el `nonce` y el backend lo compara) si el dueño lo pide.
- **Sin límite de dispositivos**: un cliente puede tener varias familias activas. Si se ve abuso, se limita a 10 y se revoca la más vieja.
- **Desarrollo local**: el cliente demo tiene `google_sub = "demo-carlos"`, que ninguna cuenta real de Google produce. En `pnpm dev`, quien ingrese con su propia cuenta de Google obtiene un cliente nuevo sin datos demo. Para ver los datos de Carlos se usan las pruebas e2e o se cambia a mano su `google_sub` en la base local. No se agrega ningún atajo al código de producción.
- **`DIAS_ABSOLUTOS_CLIENTE`** es una constante del dominio, no una variable de entorno, para no ampliar el `.env` de la SPEC 01. Si el dueño quiere configurarlo, se agrega `REFRESH_CLIENTE_ABSOLUTO_DIAS`.
- **`verifyIdToken` usa el reloj del sistema** para `exp` (§7.1). Es la única excepción al puerto `Reloj`.
