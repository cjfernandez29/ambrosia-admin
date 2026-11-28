# SPEC 04 · Sesión del equipo y núcleo de tokens

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01, 02, 03 · Cerebro: §2 (Sesión, CSRF, Autorización), §5 (roles), §6 (errores), §7 (seguridad)

## 1 · Objetivo

Construir el módulo `autenticacion` en dos partes:

1. **Núcleo de tokens**, que comparten el equipo y los clientes:
   - JWT de acceso EdDSA de 15 min.
   - Refresh opaco rotativo con detección de reuso por familia.
   - Cookies `__Host-at`, `__Host-rt` y `csrf_token`.
   - `GuardJwt`, `GuardRoles` y `GuardCsrf` globales, y el decorador `@ActorActual()`.
   - `POST /auth/refresh`.
2. **Sesión del equipo**:
   - `POST`, `GET` y `DELETE /admin/sesion`.
   - `PUT /admin/me/contrasena`.
   - Bloqueo por intentos, Argon2id y eventos de seguridad.

Al terminar, la web del admin puede ingresar, mantener la sesión 12 h renovando el acceso cada 15 min, cerrar sesión y cambiar su contraseña contra el backend real. La SPEC 05 reutiliza el núcleo para los clientes.

## 2 · Alcance

**Entra**
- Firmar y verificar JWT con `jose`.
- Refresh, rotación, familia, reuso y período de gracia.
- Cookies de sesión y CSRF.
- Guards globales `GuardJwt`, `GuardRoles` y `GuardCsrf`; decoradores `@ActorActual()` y `@SesionOpcional()`.
- Verificación de sesión no revocada en cada petición, con caché de 30 s.
- `POST /auth/refresh` para equipo y clientes.
- `POST /admin/sesion`, `GET /admin/sesion`, `DELETE /admin/sesion` y `PUT /admin/me/contrasena`.
- Puerto compartido `HasherContrasenas` (Argon2id) en `src/shared`. Lo usan esta spec, la SPEC 06, la semilla y `pnpm admin:crear`.
- Puerto público `RevocadorSesiones` (lo usa la SPEC 06).
- Migración `iniciada_en` en `sesiones`.
- Limpieza de sesiones viejas e intentos de ingreso en `limpieza.diaria`.

**No entra**
- `POST /sesion/google`, `GET /sesion` y `DELETE /sesion` de clientes: SPEC 05.
- Alta, edición y desactivación de usuarios del equipo: SPEC 06.
- Adaptadores `http/` de las webs: SPEC 19 (cliente) y SPEC 20 (admin).

## 3 · Modelo de datos

Tablas de la SPEC 03 que usa:

| Tabla | Uso | Columnas |
|---|---|---|
| `usuarios_equipo` | Por el puerto `CredencialesEquipo` del módulo `equipo` (§7.2): lee credenciales y datos de la sesión y cambia solo `hash_contrasena` (cambio propio y rehash). El resto de columnas lo escribe la SPEC 06 | `id`, `nombre`, `correo`, `hash_contrasena`, `rol`, `activo` |
| `intentos_ingreso` | Bloqueo por correo | `correo_hash`, `fallos`, `bloqueado_hasta`, `actualizado_en` |
| `sesiones` | Una fila por refresh emitido | todas |
| `eventos_seguridad` | Vía puerto `RegistroSeguridad` (SPEC 02) | — |
| `auditoria` | Vía puerto `RegistroAuditoria` (SPEC 02) | — |
| `eventos_outbox` | Evento `autenticacion.sesiones_revocadas` | — |

### 3.1 · Columna `sesiones.iniciada_en` (ya en la SPEC 03)

`iniciada_en` viene en `0001_inicial` de la SPEC 03 (`model Sesion`, `@default(now())`); esta spec no agrega migración.

**Por qué existe**: `SesionDto.iniciadaEn` de la web del cliente (SPEC 05) es el inicio de la sesión. La familia tiene varias filas, una por rotación, y la limpieza (§7.6) borra las viejas. Por eso `MIN(creada_en)` deja de ser confiable. La fila nueva de cada rotación copia el valor de la anterior.

### 3.2 · Valores de `sesiones.motivo_revocacion`

| Valor | Cuándo |
|---|---|
| `rotada` | La fila se reemplazó en un refresh (`reemplazada_por_id` apunta a la nueva) |
| `reuso` | Se detectó reuso: se revoca toda la familia |
| `cierre` | `DELETE /admin/sesion` o `DELETE /sesion` |
| `vencida` | Se intentó refrescar una fila vencida |
| `contrasena_cambiada` | `PUT /admin/me/contrasena` (las demás familias) o cambio por el administrador (SPEC 06) |
| `usuario_desactivado` | SPEC 06 |
| `rol_cambiado` | SPEC 06 |
| `correo_cambiado` | SPEC 06 |
| `titular_invalido` | El titular ya no existe, está inactivo o anonimizado |

## 4 · Dominio (`src/modules/autenticacion/domain`)

### 4.1 · Constantes (`domain/politicas.ts`)

| Constante | Valor | Origen |
|---|---|---|
| `MAXIMO_FALLOS_INGRESO` | `5` | `ambrosia-admin/src/mock-server/reglas/intentos-ingreso.ts` |
| `DURACION_BLOQUEO_MS` | `15 * 60 * 1000` | mismo archivo |
| `GRACIA_ROTACION_SEGUNDOS` | `10` | decisión de esta spec (§5.3) |
| `TTL_CACHE_SESION_SEGUNDOS` | `30` | decisión de esta spec (§7.4) |
| `LONGITUD_CONTRASENA_INGRESO` | `1–128` | `sesion.contrato.ts` del admin |
| `LONGITUD_CONTRASENA_NUEVA` | `12–128` | `usuarios.contrato.ts` del admin |

La duración de los tokens sale de las variables de entorno (SPEC 01): `JWT_ACCESO_SEGUNDOS=900`, `REFRESH_EQUIPO_HORAS=12` y `REFRESH_CLIENTE_DIAS=30`. El caso de uso las recibe por parámetro, así que el dominio no lee el entorno.

### 4.2 · Objetos de valor (`domain/value-objects/`)

| Archivo | Regla |
|---|---|
| `correo-equipo.vo.ts` | `trim()` + minúsculas; máximo 254; formato de correo. Igual que `esquemaCorreoEquipo` del admin |
| `contrasena-nueva.vo.ts` | 12–128 caracteres, sin recortar espacios. Error `VALIDACION` en el campo que indique el llamador |
| `titular-sesion.vo.ts` | `{ tipo: "equipo" \| "cliente"; id: string }` |
| `token-refresh.vo.ts` | Envoltorio del texto opaco (43 caracteres base64url). Nunca se serializa ni se registra |

### 4.3 · Agregado `Sesion` (`domain/entities/sesion.entity.ts`)

Propiedades:
- `id` y `familiaId`
- `titular: TitularSesion`
- `hashRefresh`
- `iniciadaEn`, `expiraEn` y `expiraAbsolutoEn`
- `revocadaEn`, `motivoRevocacion` y `reemplazadaPorId`
- `agente` e `ip`

Métodos:

| Método | Regla |
|---|---|
| `static iniciar({ id, titular, hashRefresh, ahora, expiraEn, expiraAbsolutoEn, agente, ip })` | `familiaId = id`; `iniciadaEn = ahora` |
| `estaVigente(ahora)` | `revocadaEn === null && expiraEn > ahora && expiraAbsolutoEn > ahora` |
| `fueRotadaHaceMenosDe(segundos, ahora)` | `motivoRevocacion === "rotada" && ahora - revocadaEn <= segundos` |
| `rotar({ nuevoId, nuevoHash, ahora, expiraEn })` | Exige `estaVigente(ahora)`. Devuelve la sesión nueva (misma `familiaId`, mismo `iniciadaEn` y `expiraAbsolutoEn`) y marca esta como `rotada` con `reemplazadaPorId = nuevoId` |
| `revocar(motivo, ahora)` | Idempotente: si ya está revocada no cambia nada |

### 4.4 · Servicios puros (`domain/services/`)

**`vencimientos.ts`**
- `vencimientoInicial(tipo, ahora, duraciones)`:
  - `equipo` → `expiraEn = expiraAbsolutoEn = ahora + REFRESH_EQUIPO_HORAS`.
  - `cliente` → `expiraEn = ahora + REFRESH_CLIENTE_DIAS`; `expiraAbsolutoEn = ahora + DIAS_ABSOLUTOS_CLIENTE` (90, SPEC 05).
- `vencimientoAlRotar(tipo, ahora, expiraAbsolutoEn, duraciones)`:
  - `equipo` → `expiraAbsolutoEn`. El refresh del equipo nunca pasa de las 12 h del ingreso.
  - `cliente` → `min(ahora + REFRESH_CLIENTE_DIAS, expiraAbsolutoEn)`. Es deslizante y tiene tope.

**`politica-bloqueo.ts`** (misma semántica que el mock)
- `bloqueoVigente(intento, ahora): Date | null`: devuelve `bloqueadoHasta` si es posterior a `ahora`.
- `siguienteIntento(intento, ahora)`:
  - Si había un bloqueo (aunque ya venció), el contador vuelve a 1.
  - Si no, suma 1.
  - Si llega a 5, `bloqueadoHasta = ahora + 15 min`.

  La versión que se ejecuta en la base es la consulta atómica de §7.2; esta función es la referencia de las pruebas unitarias.

**`calcular-iniciales.ts`**: misma regla que `ambrosia-admin/src/shared/utils/initials.ts`:
1. Toma las dos primeras palabras.
2. De cada una, la primera letra con `toLocaleUpperCase("es")`.
3. Si no hay palabras, devuelve `"?"`.

**`claims-acceso.ts`**: tipo y validación de los claims:

```ts
export type TipoTitular = "equipo" | "cliente";
export type RolActor = "cliente" | "administrador" | "cocinero" | "repartidor";

export interface ClaimsAcceso {
  sub: string;
  rol: RolActor;
  sid: string;
  tipo: TipoTitular;
  iss: string;
  aud: string;
  iat: number;
  exp: number;
  jti: string;
}

export function rolCoincideConTipo(rol: RolActor, tipo: TipoTitular): boolean {
  return tipo === "cliente" ? rol === "cliente" : rol !== "cliente";
}
```

`sid` es el **`familiaId`** de la sesión, no el id de la fila. El id de la fila cambia en cada rotación; si `sid` fuera ese id, un acceso todavía válido emitido antes de un refresh concurrente se rechazaría y la web cerraría la sesión.

### 4.5 · Errores (`domain/errors/`)

Todos extienden las clases de `src/shared/domain/error-dominio.ts`. El filtro global (SPEC 02) toma el estado HTTP de la tabla `CEREBRO.md` §6 según `codigo`.

| Clase | `codigo` | HTTP | Mensaje |
|---|---|---|---|
| `CredencialesInvalidas` | `CREDENCIALES_INVALIDAS` | 401 | "Correo o contraseña incorrectos." |
| `UsuarioInactivo` | `USUARIO_INACTIVO` | 403 | "Este usuario está desactivado." |
| `CuentaBloqueada` (extiende `ErrorDemasiadosIntentos`) | `DEMASIADOS_INTENTOS` | 429 | "Demasiados intentos fallidos. Vuelve a intentarlo más tarde." · `campos.reintentarEn` ISO |
| `SesionNoValida` (extiende `ErrorNoAutenticado`) | `NO_AUTENTICADO` | 401 | "No hay una sesión activa." |
| `TokenVencido` | `TOKEN_VENCIDO` | 401 | "Tu sesión necesita renovarse." |
| `ContrasenaActualIncorrecta` (extiende `ErrorValidacion`) | `VALIDACION` | 422 | "Los datos enviados no son válidos." · `campos.contrasenaActual = "La contraseña actual no es correcta."` |
| `SinPermiso` (lo lanza `GuardRoles`) | `SIN_PERMISO` | 403 | "Tu rol no tiene permiso para esta acción." |
| `CsrfInvalido` (lo lanza `GuardCsrf`) | `CSRF_INVALIDO` | 403 | "No pudimos verificar la petición. Recarga la página e inténtalo de nuevo." |

Los textos de `CREDENCIALES_INVALIDAS`, `USUARIO_INACTIVO`, `DEMASIADOS_INTENTOS`, `NO_AUTENTICADO`, `SIN_PERMISO` y `contrasenaActual` son los del mock del admin. Se registran en `shared/infrastructure/http/mensajes.es.ts`.

### 4.6 · Eventos

**Outbox** (sin PII, solo ids):
- `autenticacion.sesiones_revocadas` con `datos: { titularId: string }`.
- Lo consume cada instancia para invalidar su caché de sesiones (§7.4).

**Eventos de seguridad** (`RegistroSeguridad`, solo inserción):

| Tipo | Cuándo | `usuarioId` | `datos` |
|---|---|---|---|
| `INGRESO_CORRECTO` | Login correcto | usuario | `{ tipo: "equipo" }` |
| `INGRESO_FALLIDO` | Credenciales malas, usuario inactivo, intento durante el bloqueo, contraseña actual incorrecta | usuario o `null` | `{ motivo: "credenciales" \| "inactivo" \| "bloqueado" \| "contrasena_actual", correoHash }` |
| `CUENTA_BLOQUEADA` | El fallo que llega a 5 | usuario o `null` | `{ correoHash, bloqueadoHasta }` |
| `CIERRE_SESION` | `DELETE /admin/sesion` con sesión | usuario | `{ familiaId }` |
| `REUSO_REFRESH` | Reuso detectado | titular | `{ familiaId, tipo }` |
| `CONTRASENA_CAMBIADA` | `PUT /admin/me/contrasena` | usuario | `{ sesionesCerradas: n }` |
| `SESION_REVOCADA` | Refresh de una fila vencida o con titular inválido | titular | `{ familiaId, motivo }` |
| `CSRF_RECHAZADO` | `GuardCsrf` rechaza | actor o `null` | `{ ruta, metodo, causa: "origen" \| "token" }` |

`ip` y `agente` salen siempre de la petición (`request.ip` con `trustProxy`; `user-agent` recortado a 300). Nunca se guarda el correo en claro, la contraseña ni un token: solo `correoHash = CifradorPii.huella(correoNormalizado)`.

## 5 · Casos de uso (`src/modules/autenticacion/application/use-cases/`)

### 5.1 · Puertos (`application/ports/`)

| Puerto | Símbolo | Métodos |
|---|---|---|
| `EmisorTokens` | `EMISOR_TOKENS` | `firmarAcceso({ sub, rol, sid, tipo }): Promise<{ token: string; expiraEn: Date }>`; `verificarAcceso(token): Promise<ClaimsAcceso>` (lanza `TokenVencido` si solo falló `exp`, `SesionNoValida` en cualquier otro caso) |
| `RepositorioSesiones` | `REPOSITORIO_SESIONES` | `crear(sesion, tx?)`; `buscarPorHash(hash, tx?)`; `rotar(anterior, nueva, ahora, tx): Promise<boolean>` (falso si otra petición ya la rotó); `revocarFamilia(familiaId, motivo, ahora, tx?)`; `revocarDeTitular(titular, motivo, ahora, { conservarFamiliaId? }, tx?): Promise<number>`; `familiaVigente(familiaId, ahora): Promise<boolean>`; `expiracionDeFamilia(familiaId, ahora): Promise<{ expiraEn: Date; expiraAbsolutoEn: Date; iniciadaEn: Date } \| null>` |
| `CredencialesEquipo` (del módulo `equipo`, no de `autenticacion`) | `CREDENCIALES_EQUIPO` | `buscarPorCorreo(correo)`; `buscarPorId(id)` → `{ id, nombre, correo, hashContrasena, rol, activo } | null`; `actualizarHash(id, hash, tx?)`; `estadoTitular(id)` (§7.2) |
| `RepositorioIntentosIngreso` | `REPOSITORIO_INTENTOS_INGRESO` | `obtener(correoHash)`; `registrarFallo(correoHash, ahora): Promise<{ fallos; bloqueadoHasta: Date \| null }>` (atómico); `limpiar(correoHash)` |
| `VerificadorSesion` | `VERIFICADOR_SESION` | `estaVigente(titularId, familiaId): Promise<boolean>` (con caché) e `invalidar(titularId)` |
| `GeneradorTokenOpaco` | `GENERADOR_TOKEN_OPACO` | `generar(): { token; hash }`. Envuelve `generarTokenOpaco()` y `hashToken()` de la SPEC 02 |
| `ValidadorTitular` | `VALIDADOR_TITULAR` | `rolVigente(titular): Promise<RolActor \| null>`. Para `equipo`, el rol si existe y está `activo`. Para `cliente`, `"cliente"` si existe y `anonimizado_en IS NULL` (la SPEC 05 completa la parte de clientes) |

Puertos compartidos usados: `Reloj`, `GeneradorId`, `UnidadDeTrabajo`, `Outbox`, `CifradorPii` (huella del correo), `RegistroSeguridad`, `RegistroAuditoria` y `HasherContrasenas`.

**`HasherContrasenas`** es un puerto nuevo en `src/shared/application/ports/hasher-contrasenas.port.ts`, con símbolo `HASHER_CONTRASENAS`:
- `hashear(texto): Promise<string>`
- `verificar(hash, texto): Promise<boolean>`
- `necesitaRehash(hash): boolean`

Va en `shared` porque lo usan este módulo, `equipo` (SPEC 06), la semilla y `scripts/crear-administrador.ts`.

### 5.2 · Tabla de casos de uso

| Caso de uso | Entrada | Pasos | Eventos | Errores |
|---|---|---|---|---|
| `IniciarSesionEquipoUseCase` | `{ correo, contrasena, ip, agente }` | §5.4 | `INGRESO_CORRECTO`, `INGRESO_FALLIDO`, `CUENTA_BLOQUEADA` | 401 `CREDENCIALES_INVALIDAS`, 403 `USUARIO_INACTIVO`, 429 `DEMASIADOS_INTENTOS` |
| `ObtenerSesionEquipoUseCase` | `actor` (`id`, `rol`, `sesionId`) | 1. `buscarPorId(actor.id)`. 2. Si no existe, `activo = false` o `rol ≠ actor.rol` → `SesionNoValida`. 3. `expiracionDeFamilia(actor.sesionId)`; si es `null` → `SesionNoValida`. 4. Devuelve `{ usuario: { id, nombre, correo, rol, iniciales }, expiraEn: expiraAbsolutoEn }` | — | 401 `NO_AUTENTICADO` |
| `CerrarSesionUseCase` | `{ actor?, hashRefresh?, ip, agente }` | 1. Si hay `actor`, `familiaId = actor.sesionId`. Si no, y hay refresh, `familiaId` de `buscarPorHash`. 2. Si hay familia: `revocarFamilia(familiaId, "cierre")`, `Outbox.agregar(sesiones_revocadas)`, `VerificadorSesion.invalidar(titularId)`. 3. El controlador borra las cookies siempre. Es idempotente | `CIERRE_SESION` | ninguno (siempre 204) |
| `RefrescarSesionUseCase` | `{ tokenRefresh, ip, agente }` | §5.3 | `REUSO_REFRESH`, `SESION_REVOCADA` | 401 `NO_AUTENTICADO` |
| `CambiarContrasenaPropiaUseCase` | `{ actor, contrasenaActual, contrasenaNueva, ip, agente }` | §5.5 | `CONTRASENA_CAMBIADA`, `INGRESO_FALLIDO`, `CUENTA_BLOQUEADA` | 422 `VALIDACION` (`campos.contrasenaActual`), 429 `DEMASIADOS_INTENTOS`, 401 `NO_AUTENTICADO` |

### 5.3 · `RefrescarSesionUseCase` (equipo y clientes)

1. Si no hay token o no tiene 43 caracteres base64url → `SesionNoValida`.
2. `hash = sha256(token)` y `sesion = buscarPorHash(hash)`. Si no existe → `SesionNoValida`.
3. Si `sesion.revocadaEn !== null`:
   1. Si `sesion.fueRotadaHaceMenosDe(10, ahora)` → **refresh concurrente**. Devuelve `{ resultado: "ya_renovada" }`. El controlador responde 204 **sin** `Set-Cookie`.
      - Caso típico: dos pestañas que refrescan a la vez. La otra respuesta ya dejó las cookies nuevas en el navegador, así que la web repite su petición y funciona.
      - Un atacante con el token viejo no obtiene nada en esta ventana.
   2. Si `motivoRevocacion === "rotada"` (fuera de la ventana) → **reuso**. En una transacción:
      - `revocarFamilia(familiaId, "reuso")`.
      - `Outbox.agregar(sesiones_revocadas)`.
      - Evento `REUSO_REFRESH`.
      - `VerificadorSesion.invalidar(titularId)`.

      Lanza `SesionNoValida`.
   3. Cualquier otro motivo (`cierre`, `reuso`, `vencida`…) → `SesionNoValida`.
4. Si `!sesion.estaVigente(ahora)`:
   - `revocar("vencida")`.
   - Evento `SESION_REVOCADA`.
   - Lanza `SesionNoValida`.
5. `rol = ValidadorTitular.rolVigente(titular)`. Si es `null`:
   - `revocarFamilia(familiaId, "titular_invalido")`.
   - Evento `SESION_REVOCADA`.
   - Lanza `SesionNoValida`.
6. Genera `{ token, hash }` nuevos y `expiraEn = vencimientoAlRotar(...)`. En una transacción, `rotar(anterior, nueva)`:
   - `UPDATE sesiones SET revocada_en = $ahora, motivo_revocacion = 'rotada', reemplazada_por_id = $nuevo WHERE id = $anterior AND revocada_en IS NULL`.
   - Si afecta 0 filas, otra petición ganó la carrera: se revierte y se devuelve `ya_renovada`.
   - Si afecta 1 fila, `INSERT` de la nueva fila (mismos `familia_id`, `tipo_titular`, titular, `iniciada_en` y `expira_absoluto_en`; `ip` y `agente` actuales; `ultimo_uso_en = ahora`).
7. `firmarAcceso({ sub: titular.id, rol, sid: familiaId, tipo })`.
8. Devuelve `{ resultado: "renovada", tokenAcceso, tokenRefresh, expiraRefresh: expiraEn }`.

### 5.4 · `IniciarSesionEquipoUseCase`

1. `correo` ya llega normalizado del DTO. `correoHash = CifradorPii.huella(correo)`.
2. `intento = RepositorioIntentosIngreso.obtener(correoHash)`. Si `bloqueoVigente(intento, ahora)`:
   - Evento `INGRESO_FALLIDO` con motivo `bloqueado`.
   - Lanza `CuentaBloqueada(bloqueadoHasta)`.

   Todo intento durante el bloqueo responde 429, aunque la contraseña sea correcta.
3. `usuario = buscarPorCorreo(correo)`.
4. Verifica la contraseña:
   - Si `usuario` existe: `valida = HasherContrasenas.verificar(usuario.hashContrasena, contrasena)`.
   - Si no existe: `HasherContrasenas.verificar(HASH_SENUELO, contrasena)` y `valida = false`. `HASH_SENUELO` es un hash Argon2id calculado al arrancar con los mismos parámetros, para que el tiempo de respuesta no revele si el correo existe.
5. Si `!valida`:
   1. `r = registrarFallo(correoHash, ahora)` (atómico, §7.2).
   2. Si `r.bloqueadoHasta` → evento `CUENTA_BLOQUEADA` y lanza `CuentaBloqueada(r.bloqueadoHasta)`. El 5.º fallo ya responde 429.
   3. Si no → evento `INGRESO_FALLIDO` con motivo `credenciales` y lanza `CredencialesInvalidas`.

   El correo inexistente y la contraseña mala dan **el mismo** 401.
6. Si `!usuario.activo` → evento `INGRESO_FALLIDO` con motivo `inactivo` y lanza `UsuarioInactivo`. Solo se llega aquí con la contraseña correcta. No suma fallo ni limpia el contador.
7. `limpiar(correoHash)`.
8. Si `necesitaRehash(usuario.hashContrasena)` → `actualizarHash(id, hashear(contrasena))`.
9. Crea `Sesion.iniciar` con:
   - `id = familiaId = GeneradorId.siguiente()`;
   - titular `{ tipo: "equipo", id }`;
   - `expiraEn = expiraAbsolutoEn = ahora + 12 h`.

   La guarda con `crear`.
10. `firmarAcceso({ sub: id, rol, sid: familiaId, tipo: "equipo" })`.
11. Evento `INGRESO_CORRECTO`.
12. Devuelve:
    - los tokens;
    - `expiraRefresh`;
    - `SesionDto`: `{ usuario: { id, nombre, correo, rol, iniciales }, expiraEn: expiraAbsolutoEn }`.

Una entrada inválida (422 de class-validator) no llega al caso de uso, así que no cuenta como fallo.

### 5.5 · `CambiarContrasenaPropiaUseCase`

El id del usuario sale **solo** del actor de la sesión, nunca del cuerpo ni de la URL.

1. `usuario = buscarPorId(actor.id)`. Si no existe o está inactivo → `SesionNoValida`.
2. `correoHash = huella(usuario.correo)`. Si hay un bloqueo vigente → evento `INGRESO_FALLIDO` con motivo `bloqueado` y lanza `CuentaBloqueada`.
3. Si `!verificar(usuario.hashContrasena, contrasenaActual)`:
   - `registrarFallo(correoHash)`. Estos fallos **cuentan para el bloqueo** del ingreso (regla de «Mi perfil» del admin), para que no se pueda adivinar la contraseña con una sesión robada.
   - Si llega a 5 → evento `CUENTA_BLOQUEADA` y 429.
   - Si no → evento `INGRESO_FALLIDO` con motivo `contrasena_actual` y lanza `ContrasenaActualIncorrecta` (422, **no 401**: un 401 `NO_AUTENTICADO` haría que la web cierre la sesión).
4. `limpiar(correoHash)`.
5. En una transacción:
   1. `actualizarHash(id, hashear(contrasenaNueva))`.
   2. `n = revocarDeTitular({ tipo: "equipo", id }, "contrasena_cambiada", ahora, { conservarFamiliaId: actor.sesionId })`. Cierra las demás sesiones y conserva la actual.
   3. `Outbox.agregar(sesiones_revocadas)`.
   4. `RegistroAuditoria.registrar({ actorId: id, actorRol: rol, accion: "contrasena.cambiada", recurso: "usuario_equipo", recursoId: id }, tx)`.
6. `VerificadorSesion.invalidar(id)`.
7. Evento `CONTRASENA_CAMBIADA` con `{ sesionesCerradas: n }`.
8. Devuelve `void` (204).

La regla "distinta de la actual" se valida en el DTO (422 en `campos.contrasenaNueva`) y no consume intento.

### 5.6 · Puerto público `RevocadorSesiones`

Archivo: `src/modules/autenticacion/application/public/revocador-sesiones.ts`.

```ts
export const REVOCADOR_SESIONES = Symbol("REVOCADOR_SESIONES");

export type MotivoRevocacionExterna =
  | "usuario_desactivado"
  | "rol_cambiado"
  | "correo_cambiado"
  | "contrasena_cambiada";

export interface RevocadorSesiones {
  revocarDeUsuarioEquipo(
    usuarioId: string,
    motivo: MotivoRevocacionExterna,
    opciones: { conservarFamiliaId?: string },
    tx: ContextoTransaccion,
  ): Promise<number>;
  revocarDeCliente(
    clienteId: string,
    motivo: "titular_invalido",
    tx: ContextoTransaccion,
  ): Promise<number>;
}
```

`revocarDeCliente` lo usa la supresión de cuenta (SPEC 09 §5.1). Hace lo mismo que `revocarDeUsuarioEquipo` con `tipo_titular = 'cliente'`.

Comportamiento de los dos métodos, dentro de la `tx` del llamador:
1. `revocarDeTitular`.
2. `Outbox.agregar(autenticacion.sesiones_revocadas)`.
3. `VerificadorSesion.invalidar(usuarioId)` en la instancia local.
4. Devuelve la cantidad de familias revocadas.

**Cerebro**: `CEREBRO.md` §3.1 (SPEC 01) ya admite puertos públicos de comando que reciben el `ContextoTransaccion` del llamador, y la SPEC 02 §5.1 lista `RevocadorSesiones`. El motivo: desactivar un usuario debe cortar su acceso en la misma transacción, sin esperar al outbox.

## 6 · Endpoints

Todos con prefijo `/api/v1`.

| Método | Ruta | Roles | Entrada | Salida | Throttle |
|---|---|---|---|---|---|
| `POST` | `/auth/refresh` | `@Publica()` `@SinCsrf()` (solo `Origin`) | cookie `__Host-rt` | `204` + `Set-Cookie` (o `204` sin cookies si ya se renovó) | 5/min por IP |
| `POST` | `/admin/sesion` | `@Publica()` | `IniciarSesionDto` | `200 SesionDto` + `Set-Cookie` | 5/min por IP |
| `GET` | `/admin/sesion` | `administrador`, `cocinero`, `repartidor` | — | `200 SesionDto` | general |
| `DELETE` | `/admin/sesion` | `@Publica()` `@SesionOpcional()` | cookies | `204` + cookies borradas | general |
| `PUT` | `/admin/me/contrasena` | `administrador`, `cocinero`, `repartidor` | `CambiarContrasenaDto` | `204` | general |

### 6.1 · DTO (idénticos a `ambrosia-admin/src/api/sesion.contrato.ts` y `cuenta.contrato.ts`)

```ts
export class IniciarSesionDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value))
  @IsString()
  @MaxLength(254)
  @IsEmail()
  correo!: string;

  @IsString()
  @Length(1, 128)
  contrasena!: string;
}

export interface UsuarioSesionEquipoDto {
  id: string;
  nombre: string;
  correo: string;
  rol: "administrador" | "cocinero" | "repartidor";
  iniciales: string;
}

export interface SesionEquipoDto {
  usuario: UsuarioSesionEquipoDto;
  expiraEn: string;
}

export class CambiarContrasenaDto {
  @IsString()
  @Length(1, 128)
  contrasenaActual!: string;

  @IsString()
  @Length(12, 128)
  @DistintaDe("contrasenaActual", { message: "La contraseña nueva debe ser distinta de la actual." })
  contrasenaNueva!: string;
}
```

| Campo | Tipo y límites |
|---|---|
| `IniciarSesionDto.correo` | `trim` + minúsculas, correo válido, ≤ 254 |
| `IniciarSesionDto.contrasena` | 1–128. El formulario de ingreso acepta 1–128; la política 12–128 solo se aplica a contraseñas nuevas |
| `SesionDto.usuario.id` | `^[a-z0-9-]{1,64}$` (UUID v7 en minúsculas) |
| `SesionDto.usuario.nombre` | 2–80 |
| `SesionDto.usuario.correo` | correo ≤ 254 |
| `SesionDto.usuario.rol` | `administrador` \| `cocinero` \| `repartidor` |
| `SesionDto.usuario.iniciales` | 1–2 caracteres |
| `SesionDto.expiraEn` | ISO 8601 con zona: `expira_absoluto_en`, a las 12 h del ingreso |
| `CambiarContrasenaDto.contrasenaActual` | 1–128 |
| `CambiarContrasenaDto.contrasenaNueva` | 12–128, distinta de `contrasenaActual` (si no, el error va en `campos.contrasenaNueva`) |

- `@DistintaDe` es un validador propio en `shared/infrastructure/http/validators/distinta-de.validator.ts`.
- Los mensajes de validación salen de `mensajes.es.ts`.
- Las contraseñas **no** se recortan.

Ejemplo de `200` de `POST /admin/sesion`:

```json
{
  "usuario": {
    "id": "019372a4-5b6c-7d8e-9f01-23456789abcd",
    "nombre": "Ana Castillo",
    "correo": "administrador@ambrosia.com",
    "rol": "administrador",
    "iniciales": "AC"
  },
  "expiraEn": "2026-11-28T03:00:00.000Z"
}
```

### 6.2 · Cookies

| Cookie | Valor | Atributos | `Max-Age` |
|---|---|---|---|
| `__Host-at` | JWT de acceso | `HttpOnly; Secure; SameSite=Strict; Path=/` | Segundos hasta `expiraRefresh`. El navegador conserva la cookie después de que vence el JWT, y así el guard distingue "acceso vencido" (`TOKEN_VENCIDO`) de "sin sesión" |
| `__Host-rt` | Token opaco de 32 bytes en base64url (256 bits) | `HttpOnly; Secure; SameSite=Strict; Path=/` | Segundos hasta `expiraRefresh` |
| `csrf_token` | Aleatorio de 32 bytes en base64url, firmado con `@fastify/cookie` (`signed: true`) | `Secure; SameSite=Strict; Path=/` (legible por JavaScript) | Igual que `__Host-rt` |

- El prefijo `__Host-` exige `Secure`, `Path=/` y que no haya `Domain`, así que el refresh viaja en todas las peticiones a la API, no solo en `/auth/refresh`. Lo compensan `HttpOnly`, `SameSite=Strict` y que solo `/auth/refresh` lo lee.
- Login y refresh emiten las tres cookies. `csrf_token` también rota, para evitar fijación.
- `DELETE` las borra con `Max-Age=0` y los mismos atributos.
- La respuesta de `POST /admin/sesion`, `POST /auth/refresh` (cuando renueva) y `GET /admin/sesion` incluye además la cabecera `X-CSRF-Token` con el valor de la cookie `csrf_token`. Así una web servida desde otro host puede guardarlo en memoria (§13).
  - CORS agrega `exposedHeaders: ["X-CSRF-Token"]` en `main.ts`.
  - `GET /admin/sesion` crea un `csrf_token` nuevo si la petición no traía uno.
- `COOKIE_SECRETO` (32 bytes en base64) ya está en el esquema de entorno y en `.env.example` (SPEC 01 §7) y la usa `@fastify/cookie` (SPEC 02 §6.4).

### 6.3 · Errores por endpoint

**`POST /auth/refresh`**

| Caso | Respuesta |
|---|---|
| `Origin` ausente o no permitido | 403 `CSRF_INVALIDO` |
| Sin cookie, token desconocido, familia revocada, vencida o titular inválido | 401 `NO_AUTENTICADO` + cookies borradas |
| Reuso fuera de la ventana de 10 s | 401 `NO_AUTENTICADO` + familia revocada + cookies borradas |
| Más de 5 por minuto por IP | 429 `DEMASIADOS_INTENTOS` |

**`POST /admin/sesion`**

| Caso | Respuesta |
|---|---|
| `Origin` no permitido | 403 `CSRF_INVALIDO` |
| Cuerpo inválido | 422 `VALIDACION` con `campos.correo` / `campos.contrasena` (no cuenta como fallo) |
| Correo inexistente o contraseña mala (fallos 1–4) | 401 `CREDENCIALES_INVALIDAS` "Correo o contraseña incorrectos." |
| 5.º fallo o durante el bloqueo | 429 `DEMASIADOS_INTENTOS` con `campos.reintentarEn` |
| Contraseña correcta y usuario inactivo | 403 `USUARIO_INACTIVO` "Este usuario está desactivado." |
| Más de 5 por minuto por IP | 429 `DEMASIADOS_INTENTOS` (sin `reintentarEn`, del throttler) |

**`GET /admin/sesion`**

| Caso | Respuesta |
|---|---|
| Sin cookies | 401 `NO_AUTENTICADO` |
| Acceso vencido o ausente con `__Host-rt` presente | 401 `TOKEN_VENCIDO` |
| Familia revocada, usuario inactivo o cambiado | 401 `NO_AUTENTICADO` |
| Token de cliente | 403 `SIN_PERMISO` |

**`DELETE /admin/sesion`**

| Caso | Respuesta |
|---|---|
| Cualquier caso | 204 |
| Con cookies de sesión y `X-CSRF-Token` inválido | 403 `CSRF_INVALIDO` |

**`PUT /admin/me/contrasena`**

| Caso | Respuesta |
|---|---|
| Sin sesión | 401 `NO_AUTENTICADO` o `TOKEN_VENCIDO` |
| Rol cliente | 403 `SIN_PERMISO` |
| CSRF | 403 `CSRF_INVALIDO` |
| Entrada inválida | 422 `VALIDACION` con `campos.contrasenaActual` / `campos.contrasenaNueva` |
| Contraseña actual incorrecta | 422 `VALIDACION` con `campos.contrasenaActual = "La contraseña actual no es correcta."` |
| 5.º fallo o bloqueo vigente | 429 `DEMASIADOS_INTENTOS` con `campos.reintentarEn` |

## 7 · Infraestructura

### 7.1 · Adaptador `JoseEmisorTokens` (`infrastructure/adapters/jose-emisor-tokens.ts`)

**Claves**
- Se cargan una vez en `onModuleInit`:
  - `importPKCS8(JWT_CLAVE_PRIVADA, "EdDSA")`
  - `importSPKI(JWT_CLAVE_PUBLICA, "EdDSA")`
- `kid = calculateJwkThumbprint(exportJWK(clavePublica))`.

**Firmar**

```ts
const token = await new SignJWT({ rol, sid, tipo })
  .setProtectedHeader({ alg: "EdDSA", typ: "JWT", kid })
  .setSubject(sub)
  .setIssuer(env.JWT_EMISOR)
  .setAudience(env.JWT_AUDIENCIA)
  .setIssuedAt(segundosAhora)
  .setExpirationTime(segundosAhora + env.JWT_ACCESO_SEGUNDOS)
  .setJti(generadorId.siguiente())
  .sign(clavePrivada);
```

`segundosAhora = Math.floor(reloj.ahora().getTime() / 1000)`. Nunca se usa `Date.now()`.

**Verificar**

```ts
const { payload } = await jwtVerify(token, clavePublica, {
  algorithms: ["EdDSA"],
  issuer: env.JWT_EMISOR,
  audience: env.JWT_AUDIENCIA,
  currentDate: reloj.ahora(),
  clockTolerance: 5,
  requiredClaims: ["sub", "sid", "rol", "tipo", "iat", "exp", "jti"],
});
```

- `errors.JWTExpired` → `TokenVencido`.
- Cualquier otro error, o `rolCoincideConTipo` falso → `SesionNoValida`.

### 7.2 · Repositorios Prisma (`infrastructure/persistence/`)

**`PrismaSesionesRepository`**

`buscarPorHash`:

```ts
prisma.sesion.findUnique({
  where: { hashRefresh: hash },
  select: {
    id: true, familiaId: true, tipoTitular: true, usuarioEquipoId: true, clienteId: true,
    iniciadaEn: true, expiraEn: true, expiraAbsolutoEn: true,
    revocadaEn: true, motivoRevocacion: true, reemplazadaPorId: true,
  },
});
```

Usa el índice único `sesiones (hash_refresh)`.

`familiaVigente`:

```ts
const fila = await prisma.sesion.findFirst({
  where: { familiaId, revocadaEn: null, expiraAbsolutoEn: { gt: ahora } },
  select: { id: true },
});
return fila !== null;
```

Usa el índice `sesiones (familia_id)`. Una familia tiene a lo sumo unas decenas de filas, porque la limpieza borra las rotadas de más de 7 días.

`expiracionDeFamilia`: `findFirst` con el mismo `where` y `select { expiraEn, expiraAbsolutoEn, iniciadaEn }`.

`revocarFamilia`:

```ts
prisma.sesion.updateMany({
  where: { familiaId, revocadaEn: null },
  data: { revocadaEn: ahora, motivoRevocacion: motivo },
});
```

`revocarDeTitular` (equipo):

```ts
prisma.sesion.updateMany({
  where: {
    usuarioEquipoId: titular.id,
    revocadaEn: null,
    ...(conservarFamiliaId ? { familiaId: { not: conservarFamiliaId } } : {}),
  },
  data: { revocadaEn: ahora, motivoRevocacion: motivo },
});
```

- Usa `sesiones (usuario_equipo_id, revocada_en)`. Para clientes se filtra por `clienteId` y usa `sesiones (cliente_id, revocada_en)`.
- Devuelve `count` de filas. Para el evento se cuentan las familias distintas con una lectura previa `findMany({ where: <mismo where>, select: { familiaId: true }, distinct: ["familiaId"] })`.

`rotar(anterior, nueva, ahora, tx)`:

```ts
const { count } = await tx.sesion.updateMany({
  where: { id: anterior.id, revocadaEn: null },
  data: { revocadaEn: ahora, motivoRevocacion: "rotada", reemplazadaPorId: nueva.id },
});
if (count === 0) return false;
await tx.sesion.create({ data: aFila(nueva) });
return true;
```

**`CredencialesEquipo`** (puerto público del módulo `equipo`, `equipo/application/public/credenciales-equipo.ts`, símbolo `CREDENCIALES_EQUIPO`; SPEC 02 §5.1)

`usuarios_equipo` es del módulo `equipo`. Esta spec crea ese módulo con **solo** este puerto y su adaptador `PrismaCredencialesEquipo` (`equipo/infrastructure/persistence/prisma-credenciales-equipo.ts`); la SPEC 06 agrega el resto del módulo sin cambiar el puerto. `autenticacion` no tiene ningún repositorio Prisma sobre `usuarios_equipo`.

```ts
export interface CredencialEquipo {
  id: string;
  nombre: string;
  correo: string;
  hashContrasena: string;
  rol: RolEquipo;
  activo: boolean;
}

export interface CredencialesEquipo {
  buscarPorCorreo(correo: string): Promise<CredencialEquipo | null>;
  buscarPorId(id: string): Promise<CredencialEquipo | null>;
  actualizarHash(id: string, hashContrasena: string, tx?: ContextoTransaccion): Promise<void>;
  estadoTitular(id: string): Promise<{ rol: RolEquipo; activo: boolean } | null>;
}
```

Consultas de `PrismaCredencialesEquipo`:

```ts
prisma.usuarioEquipo.findUnique({
  where: { correo },
  select: { id: true, nombre: true, correo: true, hashContrasena: true, rol: true, activo: true },
});
```

- `buscarPorId`: igual con `where: { id }`.
- `actualizarHash`: `update({ where: { id }, data: { hashContrasena } })`, con la `tx` del llamador si llega.
- `estadoTitular`: `findUnique({ where: { id }, select: { rol: true, activo: true } })`.
- Es el único sitio, junto con el repositorio de la SPEC 06 (mismo módulo), que lee `hash_contrasena`. El tipo `CredencialEquipo` no sale nunca de `autenticacion` hacia un presentador.

**`PrismaIntentosIngresoRepository`**

`obtener`: `findUnique({ where: { correoHash }, select: { fallos: true, bloqueadoHasta: true } })`.

`registrarFallo` es una sola sentencia atómica, para que dos fallos simultáneos no se pisen:

```ts
const filas = await prisma.$queryRaw<{ fallos: number; bloqueado_hasta: Date | null }[]>`
  INSERT INTO intentos_ingreso (correo_hash, fallos, bloqueado_hasta, actualizado_en)
  VALUES (${correoHash}, 1, NULL, ${ahora})
  ON CONFLICT (correo_hash) DO UPDATE SET
    fallos = CASE
      WHEN intentos_ingreso.bloqueado_hasta IS NULL THEN intentos_ingreso.fallos + 1
      ELSE 1
    END,
    bloqueado_hasta = CASE
      WHEN intentos_ingreso.bloqueado_hasta IS NULL AND intentos_ingreso.fallos + 1 >= ${MAXIMO_FALLOS_INGRESO}
        THEN ${hasta}
      ELSE NULL
    END,
    actualizado_en = ${ahora}
  RETURNING fallos, bloqueado_hasta
`;
```

- `hasta = ahora + 15 min`, calculado con `Reloj`.
- Al llegar aquí el bloqueo vigente ya se descartó (§5.4 paso 2), así que un `bloqueado_hasta` no nulo es un bloqueo vencido y el contador vuelve a 1. Es la misma semántica que `registrarFallo` del mock.

`limpiar`: `deleteMany({ where: { correoHash } })`.

**`ValidadorTitularAdaptador`** (`autenticacion/infrastructure/validador-titular.adapter.ts`, sin Prisma)
- Equipo: `credencialesEquipo.estadoTitular(id)`.
- Cliente: lo agrega la SPEC 05 con el puerto público `CuentasClientes.obtenerCuentaActiva(id)` del módulo `clientes`. Mientras tanto, un titular `cliente` devuelve `null`.

### 7.3 · Hasher Argon2id (`src/shared/infrastructure/security/hasher-argon2.ts`)

```ts
const OPCIONES_ARGON2 = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;
```

- `hashear` → `argon2.hash(texto, OPCIONES_ARGON2)`.
- `verificar` → `argon2.verify(hash, texto)`. Si el hash no es válido, devuelve `false` y no lanza.
- `necesitaRehash` → `argon2.needsRehash(hash, OPCIONES_ARGON2)`.

`memoryCost` de 19 MiB y `timeCost` 2 es el mínimo de OWASP para Argon2id. La semilla (`Ambrosia-Demo-2026`) y `pnpm admin:crear` (SPEC 03 §7.3) usan este adaptador. Si se implementaron antes con `argon2` directo, se cambian para importar `HasherArgon2`.

`HASH_SENUELO` se calcula en `onModuleInit` de `AutenticacionModule` con `hashear(randomBytes(16).toString("hex"))`.

### 7.4 · Verificación de sesión en cada petición (`infrastructure/adapters/verificador-sesion-cache.ts`)

**Decisión**: consulta indexada a `sesiones` por `familia_id` con caché en memoria de 30 s por familia, e invalidación al revocar.

**Por qué**
- El JWT por sí solo no se puede revocar: dura hasta 15 min. La regla "desactivar un usuario corta su acceso" (SPEC 06) no admite esperar a que venza.
- Consultar la base en cada petición cuesta una lectura por índice (≈ 0,1 ms en la base, más la ida y vuelta del pool). Las pantallas del admin sondean cada 15 s, así que con 30 s de caché la mayoría de las peticiones no tocan la base.
- La caché se invalida al revocar:
  - en la instancia que revoca, de inmediato (`invalidar(titularId)`);
  - en las demás instancias, con el evento de outbox `autenticacion.sesiones_revocadas` (publicador cada 2 s, SPEC 02 §6.2).
- Garantía: el corte es inmediato en la instancia que revoca, tarda ≈ 2–3 s en las demás y, en el peor caso (outbox caído), 30 s.

**Implementación**
- Instancia propia de `CacheMemoria` (SPEC 02 §6.3) con un límite de **10 000** entradas, registrada como `CACHE_SESIONES`. No comparte las 500 entradas de la caché general, para no expulsar la configuración ni el menú.
  - Cada entrada ocupa ≈ 100 B, así que el máximo ronda 1 MB.
  - Si `CacheMemoria` de la SPEC 02 no recibe el límite por constructor, se le agrega ese parámetro.
- Clave: `sesion:<titularId>:<familiaId>`. Valor: `boolean`.
- `estaVigente(titularId, familiaId)` → `cache.obtenerO(clave, 30, () => repo.familiaVigente(familiaId, reloj.ahora()))`.
  - Un `false` también se guarda: una familia revocada no vuelve a estar vigente.
  - La deduplicación de cargas concurrentes de la SPEC 02 evita ráfagas de consultas.
- `invalidar(titularId)` → `cache.invalidar("sesion:" + titularId + ":")`.
- Manejador `InvalidarCacheSesionesHandler` (`application/event-handlers/`):
  - Se suscribe a `autenticacion.sesiones_revocadas` con suscripción por instancia (`instancia-<id>`, SPEC 02 §6.3).
  - Ejecuta `invalidar(datos.titularId)`.
  - No necesita `eventos_procesados`, porque invalidar es idempotente.

### 7.5 · Guards y decoradores (`src/shared/infrastructure/http/`)

Se registran como `APP_GUARD` en `AppModule`, **en este orden**:
1. `ThrottlerGuard` (SPEC 02).
2. `GuardJwt`.
3. `GuardRoles`.
4. `GuardCsrf`.

El orden de las respuestas queda: 429 → 401 → 403 (rol) → 403 (CSRF) → 422 (pipe) → reglas.

`GuardJwt` y `GuardRoles` viven en `src/modules/autenticacion/infrastructure/http/guards/`, porque dependen de `EmisorTokens` y `VerificadorSesion`. El módulo los exporta.

**Decoradores**

| Decorador | Archivo | Efecto |
|---|---|---|
| `@Publica()` | SPEC 02 | `GuardJwt` no exige sesión |
| `@SesionOpcional()` | nuevo, `decorators/sesion-opcional.decorator.ts` | Con `@Publica()`: si hay un acceso válido lo adjunta como actor; si no, sigue sin error |
| `@Roles(...roles)` | SPEC 02 | Lista de `RolActor` |
| `@SinCsrf()` | SPEC 02 | `GuardCsrf` no exige el token, pero sí `Origin` |
| `@ActorActual()` | SPEC 02 (se concreta aquí) | `createParamDecorator` que devuelve `request.actor` como `ActorAutenticado` |

`ActorAutenticado` (`src/shared/application/actor.ts`, amplía `Actor` de la SPEC 02):

```ts
export interface ActorAutenticado extends Actor {
  sesionId: string;
  tipo: "equipo" | "cliente";
}
```

**`GuardJwt`**
1. Si la ruta es `@Publica()` sin `@SesionOpcional()` → `true`.
2. `at = request.cookies["__Host-at"]` y `hayRefresh = Boolean(request.cookies["__Host-rt"])`.
3. Si no hay `at`:
   - `@SesionOpcional()` → `true`.
   - `hayRefresh` → lanza `TokenVencido`.
   - Si no → lanza `SesionNoValida`.
4. `claims = await emisorTokens.verificarAcceso(at)`.
   - Si lanza `TokenVencido` y no hay refresh → se convierte en `SesionNoValida`.
   - Con `@SesionOpcional()`, cualquier error → `true` sin actor.
5. `await verificadorSesion.estaVigente(claims.sub, claims.sid)`. Si es falso → `SesionNoValida` (o `true` sin actor con `@SesionOpcional()`).
6. `request.actor = { id: claims.sub, rol: claims.rol, sesionId: claims.sid, tipo: claims.tipo }` → `true`.

**`GuardRoles`**
1. `@Publica()` → `true`.
2. Sin metadatos `@Roles` → `SinPermiso`. Se niega por defecto. Una prueba e2e recorre todas las rutas registradas y falla si alguna no es pública ni tiene `@Roles`.
3. Si `request.actor.rol` no está en `roles` → `SinPermiso`.

Un cliente en una ruta `/admin/**` y un miembro del equipo en una ruta del cliente reciben 403.

**`GuardCsrf`** (concreta el contrato de la SPEC 02 §6.4)
1. Los métodos `GET`, `HEAD` y `OPTIONS` pasan.
2. `origen = request.headers.origin ?? origenDe(request.headers.referer)`. Si falta o no está en `CORS_ORIGENES` → `CsrfInvalido` con causa `origen`.
3. `@SinCsrf()` → `true`.
4. Si la ruta es `@Publica()` y la petición no trae `__Host-at` ni `__Host-rt` → `true` (login).
5. `cabecera = request.headers["x-csrf-token"]` y `cookie = request.cookies["csrf_token"]`. Se exigen las tres condiciones:
   - las dos existen;
   - `request.unsignCookie(cookie).valid`;
   - `compararSeguro(cabecera, cookie)` (SPEC 02 §6.6).

   Si falla → `CsrfInvalido` con causa `token`.
6. Cada rechazo registra `CSRF_RECHAZADO`.

### 7.6 · Limpieza (trabajo `limpieza.diaria`, SPEC 02)

Se agregan dos pasos:
- `DELETE FROM sesiones WHERE (revocada_en IS NOT NULL AND revocada_en < $ahora - interval '7 days') OR expira_absoluto_en < $ahora - interval '7 days'`, en lotes de 5 000 con `id IN (SELECT id ... LIMIT 5000)`.
  - El reuso se detecta durante 7 días después de cada rotación. Un token rotado más viejo responde 401 `NO_AUTENTICADO` sin revocar la familia, y sigue sin dar acceso.
- `DELETE FROM intentos_ingreso WHERE actualizado_en < $ahora - interval '1 day' AND (bloqueado_hasta IS NULL OR bloqueado_hasta < $ahora)`.

### 7.7 · Controladores (`infrastructure/http/`)

| Archivo | Rutas |
|---|---|
| `refresh.controller.ts` | `POST /auth/refresh` |
| `sesion-equipo.controller.ts` | `POST`, `GET`, `DELETE /admin/sesion` |
| `cuenta-equipo.controller.ts` | `PUT /admin/me/contrasena` |

**Escritor de cookies** (`cookies-sesion.ts`): `escribirCookiesSesion(reply, { tokenAcceso, tokenRefresh, expiraRefresh })` y `borrarCookiesSesion(reply)`.

**Presentador** (`sesion-equipo.presenter.ts`): `aSesionEquipoDto`.

Los controladores devuelven 204 con `@HttpCode(204)` y sin cuerpo cuando la tabla lo indica. Cuando el refresh responde `NO_AUTENTICADO`, el controlador borra las cookies antes de relanzar el error, así la web no vuelve a intentar con el token muerto.

### 7.8 · Módulo Nest (`autenticacion.module.ts`)

**Proveedores** (todos con `useFactory`):
- `EMISOR_TOKENS`
- `REPOSITORIO_SESIONES`
- `REPOSITORIO_INTENTOS_INGRESO`
- `VERIFICADOR_SESION`
- `CACHE_SESIONES`
- `GENERADOR_TOKEN_OPACO`
- `VALIDADOR_TITULAR`
- `REVOCADOR_SESIONES`
- los cinco casos de uso
- `GuardJwt` y `GuardRoles`

**Exporta**: `REVOCADOR_SESIONES`, `GuardJwt` y `GuardRoles`.

Los demás proveedores no se exportan: la SPEC 05 agrega sus casos de uso dentro de este mismo módulo `autenticacion`.

`HASHER_CONTRASENAS` se registra en el `SharedModule` global de la SPEC 02.

`AutenticacionModule` importa `EquipoCredencialesModule` (`equipo/infrastructure/equipo-credenciales.module.ts`), que registra y exporta solo `CREDENCIALES_EQUIPO` con `PrismaCredencialesEquipo` y no importa ningún otro módulo. Así la SPEC 06 puede hacer que `EquipoModule` importe `AutenticacionModule` (por `REVOCADOR_SESIONES`) sin ciclo ni `forwardRef`.

## 8 · Rendimiento

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 10 | Caché | Caché de 30 s de la vigencia de la familia, con invalidación por evento (§7.4) | Prueba de integración: 50 peticiones seguidas con la misma sesión hacen 1 consulta a `sesiones` (contador de consultas de Prisma) |
| 17 | Índices | `sesiones (hash_refresh)` único, `sesiones (familia_id)`, `sesiones (usuario_equipo_id, revocada_en)` y PK de `intentos_ingreso` | `EXPLAIN (ANALYZE, BUFFERS)` en la SPEC 18 sobre la semilla de volumen: `Index Scan`, nunca `Seq Scan` |
| 24 | Columnas necesarias | `select` explícito en todos los repositorios; `hash_contrasena` solo en credenciales | Revisión y prueba de que el presentador no recibe `hashContrasena` |
| 25 | Pool | Argon2 corre en el pool de hilos de libuv (asíncrono), no bloquea el hilo principal ni retiene conexiones de Prisma mientras calcula: la verificación va **antes** de abrir la transacción | Prueba de carga de la SPEC 18: 20 logins simultáneos no suben la latencia p95 de `GET /admin/contadores` por encima de 100 ms. Con más de 4 núcleos se sube `UV_THREADPOOL_SIZE` a 8 en el Dockerfile |
| 28 | Varias instancias | Sin estado en memoria salvo la caché de sesiones, que se invalida entre instancias por outbox | Prueba de integración con dos `CacheMemoria` y un evento: las dos quedan invalidadas |
| 18 | Trazas | Spans de `jose` y de Argon2 (`autenticacion.verificar_contrasena`) | Traza visible en Jaeger (SPEC 02) |

## 9 · Seguridad

- **Roles**: según la tabla de §6. Se niega por defecto (`GuardRoles` sin `@Roles` → 403).
- **Anti-IDOR**: `PUT /admin/me/contrasena` y `GET /admin/sesion` solo usan `actor.id`. Ningún endpoint de esta spec recibe un id de usuario.
- **Enumeración de cuentas**:
  - Mismo 401 y mismo mensaje para un correo inexistente y para una contraseña mala.
  - Hash señuelo para igualar tiempos.
  - `USUARIO_INACTIVO` solo con la contraseña correcta.
- **Fuerza bruta**: 5 fallos por correo → 15 min de bloqueo. El throttle es de 5/min por IP. Los fallos del cambio de contraseña cuentan para el mismo bloqueo.
- **Tokens**:
  - El acceso es EdDSA y dura 15 min.
  - El refresh tiene 256 bits y solo se guarda su SHA-256.
  - Rotación en cada uso y revocación de la familia ante reuso.
  - El equipo tiene sesión absoluta de 12 h (`REFRESH_EQUIPO_HORAS`) sin cierre por inactividad.
  - Ningún token va en el cuerpo de una respuesta.
- **CSRF**: doble envío firmado más `Origin` en toda mutación. `SameSite=Strict` en las tres cookies.
- **Validación**: class-validator con `whitelist` y `forbidNonWhitelisted`. Las contraseñas no se recortan.
- **PII**:
  - El correo nunca se guarda en `intentos_ingreso` ni en `eventos_seguridad`: solo su HMAC.
  - Pino ya oculta `contrasena`, `cookie`, `authorization` y `correo` (SPEC 02). Se agregan `contrasenaActual`, `contrasenaNueva` y `x-csrf-token` al `redact`.
- **Auditoría**: el cambio de contraseña queda en `auditoria` y en `eventos_seguridad`. Ingresos, fallos, bloqueos, cierres, reusos y rechazos de CSRF quedan en `eventos_seguridad`.

## 10 · Uso en las webs

La conexión real se hace en la SPEC 20 (admin) y la SPEC 19 (cliente). Aquí solo se mapea.

### 10.1 · `ambrosia-admin`

| Endpoint | Archivo que lo consume | `// TODO:` que se resuelve |
|---|---|---|
| `POST/GET/DELETE /admin/sesion` | Nuevo `src/modulos/autenticacion/infraestructura/http/proveedor-sesion-http.ts` (mismo `mapeador-sesion.ts` y `mapeador-error-ingreso.ts`) | `src/modulos/autenticacion/infraestructura/fabrica-proveedor-sesion.ts:6` "devolver crearProveedorSesionHttp() (POST/GET/DELETE /admin/sesion con cookie HttpOnly, specs-backend/admin/BACKEND.md §3) cuando USAR_MOCKS sea false (SPEC 20)." |
| `POST /admin/sesion` | idem | `src/modulos/autenticacion/infraestructura/mocks/proveedor-sesion-mock.ts:15` "POST /admin/sesion { correo, contrasena } → cookie HttpOnly (specs-backend/admin/BACKEND.md §3)." |
| `GET /admin/sesion` | idem (401 `NO_AUTENTICADO` → `null`) | `src/modulos/autenticacion/infraestructura/mocks/proveedor-sesion-mock.ts:24` "GET /admin/sesion (specs-backend/admin/BACKEND.md §3)." |
| `DELETE /admin/sesion` | idem | `src/modulos/autenticacion/infraestructura/mocks/proveedor-sesion-mock.ts:33` "DELETE /admin/sesion (specs-backend/admin/BACKEND.md §3)." |
| Argon2id en `POST /admin/sesion` | Desaparece con `src/mock-server/` | `src/mock-server/reglas/credenciales.ts:14` "el backend compara con hashContrasena (Argon2id) en POST /admin/sesion (specs-backend/admin/BACKEND.md §3)." |
| Usuarios demo sin contraseña en el frontend | Desaparece con `src/mock-server/`. La semilla del backend (SPEC 03 §7.2) crea los cinco usuarios con `Ambrosia-Demo-2026` | `src/mock-server/seed.ts:12` "reemplazar por GET /admin/usuarios y POST /admin/sesion del backend; la contraseña nunca viaja ni se guarda en el frontend (specs-backend/admin/BACKEND.md §2 y §3, SPEC 20)." (la parte de `GET /admin/usuarios` la cubre la SPEC 06) |
| `PUT /admin/me/contrasena` | Nuevo `src/modulos/mi-perfil/infraestructura/http/repositorio-cuenta-http.ts` | `src/modulos/mi-perfil/infraestructura/fabrica-repositorio-cuenta.ts:6` "devolver crearRepositorioCuentaHttp() (PUT /admin/me/contrasena, specs-backend/admin/BACKEND.md §14) cuando USAR_MOCKS sea false (SPEC 20)." |
| `PUT /admin/me/contrasena` | idem | `src/modulos/mi-perfil/infraestructura/mocks/repositorio-cuenta-mock.ts:13` "PUT /admin/me/contrasena { contrasenaActual, contrasenaNueva } (specs-backend/admin/BACKEND.md §14)." |
| `POST /auth/refresh` y CSRF | `src/shared/infraestructura/http/cliente-http.ts` | Sin TODO propio. La SPEC 20 agrega lo de abajo |

Cambios que la SPEC 20 hace en el admin por esta spec:
- **`cliente-http.ts`**:
  - Envía `X-CSRF-Token` en `POST`, `PUT`, `PATCH` y `DELETE`, con el valor de la cookie `csrf_token` o el último `X-CSRF-Token` recibido.
  - Ante 401 `TOKEN_VENCIDO`, llama una sola vez a `POST /auth/refresh` (una sola promesa compartida entre peticiones concurrentes) y repite la petición original.
  - Si el refresh responde 401, propaga `NO_AUTENTICADO`.
- **`src/api/error-api.ts`**: agregar `TOKEN_VENCIDO: 401`, `CSRF_INVALIDO: 403`, `ARCHIVO_INVALIDO: 422` y `SERVICIO_NO_DISPONIBLE: 503` a `ESTADOS_ERROR_API`.
- **`src/api/endpoints.ts`**: agregar `auth.refrescar: { metodo: "POST", ruta: "/auth/refresh" }` (fuera de `PREFIJO_ADMIN`) y `cuenta.cambiarContrasena` (ya existe).
- **Usuarios demo**: la contraseña de demostración pasa de `12345` a `Ambrosia-Demo-2026` (cambia la ayuda de la pantalla de ingreso si la muestra).

### 10.2 · `ambrosia-frontend`

`POST /auth/refresh` y la cabecera CSRF los usa `src/shared/infraestructura/http/http-client.ts`. Su `// TODO:` de la línea 77 ("los adaptadores http/ de la SPEC 16 usan este cliente (credenciales en cookie y cabecera anti-CSRF).") se resuelve en la SPEC 19 con el mismo comportamiento descrito arriba para el admin. La web del cliente agrega `TOKEN_VENCIDO`, `CSRF_INVALIDO`, `CREDENCIALES_INVALIDAS`, `SIN_PERMISO`, `DEMASIADOS_INTENTOS`, `ARCHIVO_INVALIDO` y `SERVICIO_NO_DISPONIBLE` a sus códigos. Los endpoints de sesión del cliente están en la SPEC 05.

## 11 · Pruebas

Reloj fijo: `RelojFijo("2026-11-27T15:00:00.000Z")` (10:00 en Lima). Las duraciones salen de `.env.test`: `JWT_ACCESO_SEGUNDOS=900` y `REFRESH_EQUIPO_HORAS=12`.

### 11.1 · Unitarias (`*.spec.ts`, fakes en memoria)

**Dominio**
- `politica-bloqueo`:
  - 4 fallos → `{ fallos: 4, bloqueadoHasta: null }`.
  - 5.º fallo → `bloqueadoHasta = 2026-11-27T15:15:00.000Z`.
  - Un fallo con bloqueo vencido → `{ fallos: 1, bloqueadoHasta: null }`.
  - `bloqueoVigente` a las `15:14:59.999Z` → la fecha; a las `15:15:00.000Z` → `null`.
- `vencimientos`:
  - Equipo: inicial `2026-11-28T03:00:00.000Z` para `expiraEn` y para `expiraAbsolutoEn`.
  - Equipo: al rotar a las 11 h 59 min sigue en `03:00:00.000Z`.
- `calcular-iniciales`:
  - "Ana Castillo" → "AC".
  - "Luis" → "L".
  - "  " → "?".
  - "Ángel de la Cruz" → "ÁD".
- `Sesion`:
  - `rotar` sobre una sesión revocada lanza error.
  - `fueRotadaHaceMenosDe(10)` es verdadero a los 10 s y falso a los 11 s.
- `rolCoincideConTipo("cliente", "equipo")` → `false`.

**Casos de uso**
- `IniciarSesionEquipoUseCase`:
  - Correo inexistente y contraseña mala devuelven el mismo error y el mismo mensaje. El hasher fake registra una llamada a `verificar` en los dos casos.
  - Inactivo con contraseña correcta → `UsuarioInactivo` y el contador no cambia.
  - Inactivo con contraseña mala → `CredencialesInvalidas`.
  - Login correcto con hash viejo (`necesitaRehash = true`) → `actualizarHash` llamado una vez.
  - Login correcto → `limpiar` llamado y evento `INGRESO_CORRECTO`.
- `RefrescarSesionUseCase`:
  - Token desconocido → `SesionNoValida`.
  - Fila rotada hace 5 s → `ya_renovada`, sin revocar.
  - Fila rotada hace 60 s → familia revocada con motivo `reuso`, un evento `REUSO_REFRESH`, un evento de outbox `autenticacion.sesiones_revocadas` y `SesionNoValida`.
  - Fila vencida → motivo `vencida` y `SesionNoValida`.
  - Titular inactivo → motivo `titular_invalido`.
  - `rotar` devuelve `false` → `ya_renovada`.
- `CambiarContrasenaPropiaUseCase`:
  - Actual incorrecta → error con `campos.contrasenaActual`, y el fake de intentos tiene 1 fallo.
  - 5.ª incorrecta → `CuentaBloqueada`.
  - Correcta → hash actualizado, `revocarDeTitular` con `conservarFamiliaId = actor.sesionId` y auditoría `contrasena.cambiada` sin la contraseña en `datos`.

**Infraestructura sin base**
- `JoseEmisorTokens`:
  - El token firmado trae `alg: "EdDSA"`, `exp - iat = 900` y los 9 claims.
  - Con el reloj en `iat + 905` → `TokenVencido`. Con `iat + 904` → válido (`clockTolerance` de 5 s).
  - Token firmado con otra clave → `SesionNoValida`.
  - `aud` distinta → `SesionNoValida`.
  - `alg: "HS256"` → `SesionNoValida`.
- `HasherArgon2`: el hash empieza con `$argon2id$v=19$m=19456,t=2,p=1$`; `verificar` de un texto ≠ → `false`; `verificar` con un hash corrupto → `false`.

### 11.2 · Integración (Testcontainers, `test/integration/autenticacion/`)

- `registrarFallo`: 10 llamadas concurrentes sobre el mismo `correo_hash` dejan `fallos = 10` o el bloqueo puesto, nunca menos fallos de los enviados antes del bloqueo.
- `rotar`: dos rotaciones concurrentes de la misma fila → exactamente una devuelve `true` y existe una sola fila nueva.
- `revocarDeTitular` con `conservarFamiliaId` deja vigente solo esa familia.
- `VerificadorSesionCache`:
  - 50 llamadas → 1 consulta.
  - Tras `invalidar(titularId)` → 1 consulta más.
  - El evento de outbox invalida una segunda instancia de la caché.
- Limpieza: una fila rotada hace 8 días se borra; una de hace 6 días queda.
- `eventos_seguridad`: después de un login fallido, la fila tiene `datos.correoHash` de 64 hex y ningún campo contiene `@`.

### 11.3 · E2E (`test/e2e/autenticacion/sesion-equipo.e2e-spec.ts`, semilla demo)

Las peticiones llevan `Origin: http://127.0.0.1:3005`.

1. `POST /admin/sesion` con `{ correo: "  ADMINISTRADOR@ambrosia.com ", contrasena: "Ambrosia-Demo-2026" }`:
   - Responde 200 con `usuario.iniciales = "AC"`, `usuario.rol = "administrador"` y `expiraEn = ahora + 12 h`.
   - Trae tres `Set-Cookie`: `__Host-at` y `__Host-rt` con `HttpOnly; Secure; SameSite=Strict; Path=/`, y `csrf_token` sin `HttpOnly`.
   - Trae la cabecera `X-CSRF-Token`.
   - El cuerpo no contiene ningún token.
2. Contraseña mala 4 veces → cuatro 401 `CREDENCIALES_INVALIDAS` con el mensaje exacto. La 5.ª → 429 con `campos.reintentarEn = "2026-11-27T15:15:00.000Z"`. Una 6.ª con la contraseña correcta → 429. Con el reloj en `15:15:00.000Z` y la contraseña correcta → 200, y la fila de `intentos_ingreso` ya no existe.
3. `noexiste@ambrosia.com` → 401 con el mismo cuerpo que el punto 2.
4. Usuario desactivado (`UPDATE` directo en la prueba):
   - Con la contraseña correcta → 403 `USUARIO_INACTIVO`.
   - Con la contraseña mala → 401 `CREDENCIALES_INVALIDAS`.
5. `{ correo: "no-es-correo", contrasena: "" }` → 422 con `campos.correo` y `campos.contrasena`. `intentos_ingreso` no cambia.
6. `GET /admin/sesion` con las cookies → 200, el mismo `SesionDto` del punto 1 y la cabecera `X-CSRF-Token`.
7. Con el reloj en `+16 min`:
   - `GET /admin/sesion` → 401 `TOKEN_VENCIDO`.
   - `POST /auth/refresh` → 204 con tres cookies nuevas.
   - `GET /admin/sesion` con las cookies nuevas → 200 con el mismo `expiraEn`.
8. **Reuso**:
   - Se refresca con el `__Host-rt` original a `+16 min + 11 s` → 401 `NO_AUTENTICADO` con cookies borradas.
   - El `__Host-rt` nuevo → 401.
   - `eventos_seguridad` tiene 1 `REUSO_REFRESH`.
   - El acceso nuevo, todavía vigente, → 401 `NO_AUTENTICADO` en la siguiente petición (caché invalidada).
9. **Concurrencia**: dos `POST /auth/refresh` con el mismo token en paralelo → uno da 204 con cookies y el otro 204 sin cookies. La familia sigue vigente.
10. **Tope de 12 h**: a `+12 h + 1 s` → `POST /auth/refresh` 401 `NO_AUTENTICADO`.
11. **CSRF**:
    - `PUT /admin/me/contrasena` sin `X-CSRF-Token` → 403 `CSRF_INVALIDO` y un evento `CSRF_RECHAZADO`.
    - Con un token distinto → 403.
    - Con `Origin: https://malicioso.example` → 403.
    - Con `X-CSRF-Token` igual a la cookie → pasa.
12. **`PUT /admin/me/contrasena`**:
    - `{ contrasenaActual: "mala", contrasenaNueva: "Nueva-Clave-2026" }` → 422 con `campos.contrasenaActual = "La contraseña actual no es correcta."`. La sesión sigue activa.
    - `{ contrasenaActual: "Ambrosia-Demo-2026", contrasenaNueva: "corta" }` → 422 con `campos.contrasenaNueva`.
    - Una nueva igual a la actual → 422 con `campos.contrasenaNueva = "La contraseña nueva debe ser distinta de la actual."`.
    - Con dos sesiones abiertas (A y B), cambiar desde A → 204. B recibe 401 `NO_AUTENTICADO` en su siguiente petición; A sigue con 200. `POST /admin/sesion` con la contraseña vieja → 401; con la nueva → 200.
13. **`DELETE /admin/sesion`**:
    - Con sesión → 204 con cookies en `Max-Age=0`. `GET /admin/sesion` con las cookies viejas → 401 `NO_AUTENTICADO`.
    - Sin cookies → 204.
14. **Roles**:
    - El cocinero en `GET /admin/sesion` → 200.
    - Un acceso firmado con `tipo: "cliente"` en `GET /admin/sesion` → 403 `SIN_PERMISO`.
15. **Throttle**: 6 `POST /admin/sesion` en un minuto desde la misma IP → la 6.ª da 429.
16. **Rutas sin `@Roles`**: se recorren las rutas del `RoutesResolver` y ninguna no pública carece de `@Roles`.

## 12 · Criterios de aceptación

1. `pnpm verificar`, `pnpm test:integracion` y `pnpm test:e2e` en verde. Cobertura ≥ 90 % en `modules/autenticacion/domain` y `application`.
2. Con la semilla demo, `POST /api/v1/admin/sesion` con `administrador@ambrosia.com` / `Ambrosia-Demo-2026` responde 200, deja las tres cookies y ningún token en el cuerpo.
3. El acceso dura 900 s y lleva los claims `sub`, `rol`, `sid`, `tipo`, `iss`, `aud`, `iat`, `exp` y `jti`, firmado con EdDSA.
4. El 5.º fallo seguido con el mismo correo responde 429 con `campos.reintentarEn` a 15 min. Durante el bloqueo, también la contraseña correcta responde 429.
5. Correo inexistente y contraseña mala responden byte a byte el mismo cuerpo, salvo `traceId`.
6. Reusar un refresh rotado hace más de 10 s revoca toda la familia y deja un `REUSO_REFRESH`.
7. La sesión del equipo no pasa de 12 h desde el ingreso aunque se refresque.
8. Revocar una familia corta el acceso en la misma instancia en la siguiente petición.
9. Toda mutación sin `X-CSRF-Token` válido o con un `Origin` ajeno responde 403 `CSRF_INVALIDO`.
10. `PUT /admin/me/contrasena` cierra las demás sesiones y conserva la actual. La contraseña actual incorrecta responde 422, nunca 401.
11. Ninguna fila de `eventos_seguridad` ni línea de log contiene un correo en claro, una contraseña o un token.
12. `RevocadorSesiones` figura en la SPEC 02 §5.1 como puerto de comando (`CEREBRO.md` §3.1); `.env.example` con `COOKIE_SECRETO`.

## 13 · Supuestos y pendientes

- **Despliegue de cookies (decidido, `CEREBRO.md` §2)**: `__Host-` no admite `Domain`, así que las cookies quedan en el host que responde. Cada web sirve `/api/v1/*` en su mismo origen con `rewrites` de `next.config.ts` hacia `URL_BACKEND`. Con eso el `proxy.ts` de Next ve las cookies, el JavaScript lee `csrf_token` y CORS queda solo como defensa. La cabecera `X-CSRF-Token` en las respuestas de sesión se mantiene como respaldo.
- **Desarrollo (decidido)**: las cookies no se separan por puerto. El cliente se abre en `http://localhost:3004` y el admin en `http://127.0.0.1:3005`, y los dos hacen `rewrites` a `http://localhost:4000`. Así cada web tiene sus propias cookies. Chrome y Firefox aceptan `Secure` en `localhost` y `127.0.0.1` sin TLS.
- **`POST /auth/refresh` responde 204 sin cuerpo**: las webs no necesitan `expiraEn` al refrescar. El del equipo es fijo y el del cliente se vuelve a leer con `GET /sesion` si hace falta.
- **Período de gracia de 10 s**: decisión de esta spec para no cerrar la sesión cuando dos pestañas refrescan a la vez. Durante la gracia no se emiten cookies, así que no da ventaja a un atacante.
- **Throttle de 5/min por IP en `/auth/refresh`** (CEREBRO §7): con muchos usuarios detrás de la misma IP (por ejemplo, la cocina con varios equipos) podría quedarse corto. Se vigila en la SPEC 18 y, si hace falta, la clave pasa a IP + hash del refresh.
- **Excepción del cerebro**: `RevocadorSesiones` es un puerto público de escritura (§5.6).
- **Ownership de `usuarios_equipo`**: la tabla es del módulo `equipo`. `autenticacion` lee credenciales y cambia `hash_contrasena` solo por el puerto `CredencialesEquipo`. Como la SPEC 04 va antes que la 06, aquí se crea el módulo `equipo` con ese puerto y nada más.
- **El contrato anterior del admin pedía guardar el correo en la auditoría de ingresos**. Por minimización (Ley N.° 29733) se guarda su HMAC, que permite buscar los eventos de un correo concreto calculando la huella.
- **Contraseña demo**: `Ambrosia-Demo-2026` (SPEC 03), no `12345` como en el mock del admin.
