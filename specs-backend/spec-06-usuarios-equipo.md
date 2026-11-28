# SPEC 06 · Usuarios del equipo y repartidores

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01, 02, 03, 04 · Cerebro: §3.3 (módulo `equipo`), §5 (roles), §6, §7

## 1 · Objetivo

Crear el módulo `equipo`, que administra a las personas del restaurante. Con él, el administrador puede:

- listar, buscar, crear y editar usuarios del equipo;
- activarlos y desactivarlos;
- obtener la lista de repartidores para asignar entregas.

Las reglas protegen al equipo: correo único, nadie cambia su propio rol ni se desactiva, y siempre queda al menos un administrador activo. Cualquier cambio sensible (desactivar, rol, correo o contraseña) corta de inmediato las sesiones del afectado.

También expone el puerto público `ConsultaEquipo`, que usará el módulo `pedidos` (SPEC 15) para validar al repartidor al asignar.

## 2 · Alcance

**Entra**
- `GET /admin/usuarios`, `POST /admin/usuarios`, `PUT /admin/usuarios/{id}` y `PATCH /admin/usuarios/{id}/estado`.
- `GET /admin/repartidores?activos=`.
- Revocación de sesiones con `RevocadorSesiones` (SPEC 04 §5.6).
- Auditoría y eventos de seguridad.
- Puerto público `application/public/consulta-equipo.ts`.

**No entra**
- Ingreso, sesión y cambio de la contraseña propia: SPEC 04.
- Asignar entregas, mis entregas y pedidos asignados: SPEC 15. Esa spec usa `ConsultaEquipo`.
- Borrado físico de usuarios: los usuarios no se borran, se desactivan.

## 3 · Modelo de datos

Tablas de la SPEC 03 que usa:

| Tabla | Uso |
|---|---|
| `usuarios_equipo` | Dueño de la tabla. Columnas: `id`, `nombre`, `nombre_clave`, `correo` (único), `hash_contrasena`, `rol`, `activo`, `creado_en`, `actualizado_en` |
| `sesiones` | Solo a través de `RevocadorSesiones` (módulo `autenticacion`) |
| `auditoria` | `RegistroAuditoria` dentro de la transacción |
| `eventos_seguridad` | `RegistroSeguridad` |
| `eventos_outbox` | Lo escribe `RevocadorSesiones` (`autenticacion.sesiones_revocadas`) |

**Índices que usa** (SPEC 03 §6):
- `usuarios_equipo (correo)` único: unicidad y búsqueda exacta.
- `usuarios_equipo (rol, activo, nombre)`: repartidores activos y conteo de administradores activos.
- `usuarios_equipo (nombre_clave)`: orden de la lista.

No hace falta ninguna migración nueva.

**Un solo dueño**: `usuarios_equipo` es de este módulo. La SPEC 04 ya creó el módulo `equipo` con el puerto `CredencialesEquipo` (credenciales y cambio de `hash_contrasena`), que `autenticacion` usa para el ingreso, el cambio propio y el rehash. Esta spec agrega el resto del módulo y no cambia ese puerto. Ninguna respuesta devuelve `hash_contrasena`.

## 4 · Dominio (`src/modules/equipo/domain`)

### 4.1 · Objetos de valor (`value-objects/`)

| Archivo | Regla |
|---|---|
| `nombre-usuario.vo.ts` | `trim`, espacios colapsados, 2–80 caracteres, sin `<`, `>` ni caracteres de control (`TextoSeguro`, SPEC 02). `clave = normalizarClave(nombre)` |
| `correo-equipo.vo.ts` | `trim` + minúsculas, formato de correo, ≤ 254. Mismo criterio que la SPEC 04 |
| `rol-equipo.vo.ts` | `administrador` \| `cocinero` \| `repartidor` |

La contraseña no es parte del dominio de `equipo`: el caso de uso recibe el texto validado (12–128) y lo pasa a `HasherContrasenas` (SPEC 04 §5.1). La entidad solo guarda el hash.

### 4.2 · Agregado `UsuarioEquipo` (`entities/usuario-equipo.entity.ts`)

Propiedades: `id`, `nombre: NombreUsuario`, `correo: CorreoEquipo`, `hashContrasena`, `rol`, `activo`, `creadoEn` y `actualizadoEn`.

| Método | Regla |
|---|---|
| `static crear({ id, nombre, correo, hashContrasena, rol, ahora })` | `activo = true`; `creadoEn = actualizadoEn = ahora` |
| `editar(cambios, { actorId, administradoresActivos, ahora })` | Aplica solo los campos que cambian de valor. Devuelve `CambiosAplicados { nombre, correo, contrasena, rol: { anterior, nuevo } \| null }`. Reglas en §4.3 |
| `cambiarEstado(activo, { actorId, administradoresActivos, ahora })` | Si el estado ya es el pedido, devuelve `false` y no cambia nada. Reglas en §4.3 |

`administradoresActivos` es la cantidad de usuarios con `rol = administrador` y `activo = true`, contando al propio usuario si cumple. La lee el caso de uso con bloqueo (§7.2).

### 4.3 · Reglas (`services/reglas-equipo.ts`, puras)

| Regla | Cuándo | Error |
|---|---|---|
| `noCambiarPropioRol` | `cambios.rol` existe, es distinto del rol actual y `usuario.id === actorId` | `REGLA_NEGOCIO` "No puedes cambiar tu propio rol." |
| `quedaUnAdministrador` (rol) | El usuario es administrador activo, el rol nuevo es otro y `administradoresActivos === 1` | `REGLA_NEGOCIO` "Debe quedar al menos un administrador activo." |
| `noDesactivarse` | `activo = false` y `usuario.id === actorId` | `REGLA_NEGOCIO` "No puedes desactivar tu propio usuario." |
| `quedaUnAdministrador` (estado) | `activo = false`, el usuario es administrador activo y `administradoresActivos === 1` | `REGLA_NEGOCIO` "Debe quedar al menos un administrador activo." |
| `correoLibre` | Otro usuario ya tiene ese correo | `CONFLICTO` "Ya existe un usuario con ese correo." con `campos.correo` |

Los textos son los del mock (`ambrosia-admin/src/mock-server/handlers/usuarios.ts`). La regla de cambiar el propio rol se revisa antes que la del último administrador, en el mismo orden que el mock.

### 4.4 · Errores (`errors/`)

| Clase | `codigo` | HTTP | Mensaje |
|---|---|---|---|
| `UsuarioNoEncontrado` | `NO_ENCONTRADO` | 404 | "El usuario no existe." |
| `CorreoEnUso` (extiende `ErrorConflicto`) | `CONFLICTO` | 409 | "Ya existe un usuario con ese correo." · `campos.correo` igual |
| `ReglaEquipo` (extiende `ErrorReglaNegocio`) | `REGLA_NEGOCIO` | 422 | uno de los textos de §4.3 |
| `SinCambios` (extiende `ErrorValidacion`) | `VALIDACION` | 422 | "Los datos enviados no son válidos." · `campos._raiz = "No hay cambios para guardar."` |

### 4.5 · Eventos

**Eventos de seguridad** (`RegistroSeguridad`; `usuarioId` es el afectado y `actorId` el administrador):

| Tipo | Cuándo | `datos` |
|---|---|---|
| `USUARIO_CREADO` | Alta | `{ rol }` |
| `ROL_CAMBIADO` | El rol cambia | `{ rolAnterior, rolNuevo }` |
| `USUARIO_DESACTIVADO` | `activo` pasa de `true` a `false` | `{ sesionesCerradas }` |
| `CONTRASENA_CAMBIADA` | El administrador fija otra contraseña | `{ porAdministrador: true, sesionesCerradas }` |
| `SESION_REVOCADA` | Cambio de correo con sesiones cerradas | `{ motivo: "correo_cambiado", sesionesCerradas }` |

**Auditoría** (`RegistroAuditoria`, recurso `usuario_equipo`, `recursoId = id`):

| Acción | `datos` |
|---|---|
| `usuario.creado` | `{ rol }` |
| `usuario.editado` | `{ campos: ["nombre", "correo", "contrasena", "rol"] }` (solo los que cambiaron) y `{ rolAnterior, rolNuevo }` si cambió el rol |
| `usuario.activado` | `{}` |
| `usuario.desactivado` | `{}` |

Nunca se guarda la contraseña ni el hash. Tampoco el correo, porque el `recursoId` basta para ubicar al usuario.

**Outbox**: este módulo no emite eventos propios. `RevocadorSesiones` agrega `autenticacion.sesiones_revocadas` en la misma transacción.

## 5 · Casos de uso (`src/modules/equipo/application/use-cases/`)

### 5.1 · Puertos (`application/ports/`)

| Puerto | Símbolo | Métodos |
|---|---|---|
| `RepositorioUsuariosEquipo` | `REPOSITORIO_USUARIOS_EQUIPO` | `listar({ pagina, tamano, texto })`; `buscarParaEditar(id, tx)` (con `FOR UPDATE`); `contarAdministradoresActivos(tx)` (bloquea las filas); `existeCorreo(correo, excluirId?, tx?)`; `crear(usuario, tx)`; `guardar(usuario, tx)`; `listarRepartidores({ soloActivos })`; `obtenerRepartidorActivo(id, tx?)`; `nombres(ids)`; `repartidoresIncluyendo(incluirIds)` |

Usa además:
- de `src/shared`: `HasherContrasenas`, `Reloj`, `GeneradorId`, `UnidadDeTrabajo`, `RegistroAuditoria` y `RegistroSeguridad`;
- de `autenticacion/application/public`: `RevocadorSesiones`.

### 5.2 · Tabla

Todos reciben el `actor` (`ActorAutenticado`, rol `administrador`).

| Caso de uso | Entrada | Pasos | Eventos | Errores |
|---|---|---|---|---|
| `ListarUsuariosUseCase` | `{ pagina, tamano, q? }` | 1. `texto = q ? normalizarClave(q) : ""`. 2. `repo.listar(...)`. 3. Devuelve `Pagina<UsuarioEquipoDto>` | — | — |
| `CrearUsuarioUseCase` | `{ nombre, correo, contrasena, rol }` | §5.3 | `USUARIO_CREADO`; auditoría `usuario.creado` | 409 `CONFLICTO` (`campos.correo`) |
| `EditarUsuarioUseCase` | `{ id, nombre?, correo?, contrasena?, rol? }` | §5.4 | `ROL_CAMBIADO`, `CONTRASENA_CAMBIADA`, `SESION_REVOCADA`; auditoría `usuario.editado` | 404, 409, 422 `REGLA_NEGOCIO`, 422 `VALIDACION` (sin cambios) |
| `CambiarEstadoUsuarioUseCase` | `{ id, activo }` | §5.5 | `USUARIO_DESACTIVADO`; auditoría `usuario.activado` / `usuario.desactivado` | 404, 422 `REGLA_NEGOCIO` |
| `ListarRepartidoresUseCase` | `{ activos?: "true" \| "false" }` | `repo.listarRepartidores({ soloActivos: activos === "true" })`. Sin `activos`, o con `"false"`, devuelve también los inactivos (igual que el mock) | — | — |

### 5.3 · `CrearUsuarioUseCase`

1. Construye los objetos de valor: `NombreUsuario` y `CorreoEquipo`.
2. `hash = HasherContrasenas.hashear(contrasena)`. Va **antes** de abrir la transacción, para no retener una conexión durante ≈ 50 ms de Argon2.
3. En una transacción:
   1. Si `existeCorreo(correo, undefined, tx)` → `CorreoEnUso`.
   2. `UsuarioEquipo.crear({ id: GeneradorId.siguiente(), ... })` y `repo.crear(usuario, tx)`. Si el `INSERT` falla con `P2002` en `correo` (carrera), se traduce a `CorreoEnUso`.
   3. `RegistroAuditoria.registrar({ accion: "usuario.creado", ... }, tx)`.
4. Evento `USUARIO_CREADO`.
5. Devuelve `UsuarioEquipoDto` (201).

### 5.4 · `EditarUsuarioUseCase`

1. Si el DTO no trae ningún campo → `SinCambios`. El pipe lo valida con `@AlMenosUno()` (§6.1), así que no llega al caso de uso. El caso de uso lo repite como defensa.
2. Si viene `contrasena` → `hash = hashear(contrasena)`, fuera de la transacción.
3. En una transacción:
   1. `usuario = repo.buscarParaEditar(id, tx)`. Si no existe → `UsuarioNoEncontrado`.
   2. Si `cambios.rol` existe y es distinto del rol actual → `administradoresActivos = repo.contarAdministradoresActivos(tx)`.
   3. Si `cambios.correo` existe y es distinto del actual, y `existeCorreo(cambios.correo, id, tx)` → `CorreoEnUso`.
   4. `aplicados = usuario.editar(cambios, { actorId: actor.id, administradoresActivos, ahora })`. Lanza `ReglaEquipo`.
   5. Si no cambió nada (todos los valores eran iguales) → devuelve el DTO actual sin escribir, sin auditoría y sin eventos.
   6. `repo.guardar(usuario, tx)`. `P2002` en `correo` → `CorreoEnUso`.
   7. Revocación de sesiones, si cambió `rol`, `correo` o `contrasena`:
      - `motivo`, por prioridad: `rol_cambiado` > `correo_cambiado` > `contrasena_cambiada`.
      - `conservarFamiliaId = actor.sesionId` **solo si** `id === actor.id` (el administrador cambia su propio correo o contraseña desde la lista; su rol no puede cambiarlo). Así no se cierra su propia sesión actual.
      - `n = RevocadorSesiones.revocarDeUsuarioEquipo(id, motivo, { conservarFamiliaId }, tx)`.
   8. `RegistroAuditoria.registrar({ accion: "usuario.editado", datos }, tx)`.
4. Eventos de seguridad, según lo que cambió: `ROL_CAMBIADO`, `CONTRASENA_CAMBIADA` y `SESION_REVOCADA` (este último solo para el correo).
5. Devuelve `UsuarioEquipoDto` (200).

Cambiar solo el nombre no cierra sesiones. `GET /admin/sesion` lee el nombre de la base en cada llamada (SPEC 04 §5.2), y el JWT no lleva el nombre.

### 5.5 · `CambiarEstadoUsuarioUseCase`

1. En una transacción:
   1. `usuario = repo.buscarParaEditar(id, tx)`. Si no existe → `UsuarioNoEncontrado`.
   2. Si `activo === false` → `administradoresActivos = contarAdministradoresActivos(tx)`.
   3. `cambio = usuario.cambiarEstado(activo, { actorId: actor.id, administradoresActivos, ahora })`. Lanza `ReglaEquipo`.
   4. Si `cambio === false` (ya estaba así) → devuelve el DTO sin escribir. La operación es idempotente.
   5. `repo.guardar(usuario, tx)`.
   6. Si se desactivó → `n = RevocadorSesiones.revocarDeUsuarioEquipo(id, "usuario_desactivado", {}, tx)`.
   7. Auditoría `usuario.desactivado` o `usuario.activado`.
2. Si se desactivó → evento `USUARIO_DESACTIVADO` con `{ sesionesCerradas: n }`.
3. Devuelve `UsuarioEquipoDto`.

Desactivar corta el acceso en la siguiente petición del afectado:
- `RevocadorSesiones` revoca sus familias e invalida la caché local de sesiones.
- El evento de outbox invalida la caché de las demás instancias en ≈ 2–3 s (SPEC 04 §7.4).
- El usuario ya no puede refrescar ni ingresar: 403 `USUARIO_INACTIVO` con la contraseña correcta.

### 5.6 · Puerto público `ConsultaEquipo` (`application/public/consulta-equipo.ts`)

```ts
export const CONSULTA_EQUIPO = Symbol("CONSULTA_EQUIPO");

export interface RepartidorPublico {
  id: string;
  nombre: string;
}

export interface ConsultaEquipo {
  obtenerRepartidorActivo(
    id: string,
    tx?: ContextoTransaccion,
  ): Promise<RepartidorPublico | null>;
  nombres(ids: string[]): Promise<Map<string, string>>;
  repartidores(opciones: { incluirIds: string[] }): Promise<RepartidorPublico[]>;
}
```

- Devuelve `null` si el usuario no existe, no tiene rol `repartidor` o está inactivo.
- La SPEC 15 lo usa en `POST /admin/entregas/{id}/asignar`: con `null` responde 422 `REGLA_NEGOCIO` ("Repartidor inexistente, con otro rol o inactivo"). El texto lo define la SPEC 15.
- Con `tx`, la lectura se hace dentro de la transacción del llamador con `FOR SHARE`. Así, una desactivación concurrente espera a que termine la asignación, o la asignación ve al repartidor ya inactivo.
- `nombres(ids)`: nombre de cada usuario del equipo (de cualquier rol, activo o no), en **una** consulta `SELECT id, nombre FROM usuarios_equipo WHERE id IN (...)`. Con `ids` vacío no consulta. Lo usa la SPEC 15 para mostrar el repartidor de cada pedido.
- `repartidores({ incluirIds })`: repartidores activos más los de `incluirIds` aunque estén inactivos, ordenados por `nombre`, en una consulta (`rol = 'repartidor' AND (activo = true OR id IN (...))`, índice `(rol, activo, nombre)`). Lo usa la SPEC 15 en la lista de pedidos asignados, para que un repartidor ya desactivado siga apareciendo junto a sus pedidos.
- Implementación: métodos del repositorio (§7.1). Es un puerto de lectura (`CEREBRO.md` §3.1, SPEC 02 §5.1).

## 6 · Endpoints

Prefijo `/api/v1`. Todos con `@Roles("administrador")` y throttle general. Las mutaciones exigen CSRF (SPEC 04 §7.5).

| Método | Ruta | Entrada | Salida |
|---|---|---|---|
| `GET` | `/admin/usuarios` | query `ConsultaUsuariosDto` | `200 Pagina<UsuarioEquipoDto>` |
| `POST` | `/admin/usuarios` | `CrearUsuarioDto` | `201 UsuarioEquipoDto` |
| `PUT` | `/admin/usuarios/{id}` | `EditarUsuarioDto` | `200 UsuarioEquipoDto` |
| `PATCH` | `/admin/usuarios/{id}/estado` | `CambiarEstadoUsuarioDto` | `200 UsuarioEquipoDto` |
| `GET` | `/admin/repartidores` | query `ConsultaRepartidoresDto` | `200 RepartidorDto[]` |

### 6.1 · DTO (idénticos a `ambrosia-admin/src/api/usuarios.contrato.ts` y `entregas.contrato.ts`)

```ts
export const ROLES_EQUIPO = ["administrador", "cocinero", "repartidor"] as const;
export type RolEquipo = (typeof ROLES_EQUIPO)[number];

export class ConsultaUsuariosDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pagina: number = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  tamano: number = 10;

  @IsOptional()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MaxLength(80)
  q?: string;
}

export class CrearUsuarioDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @Length(2, 80)
  @TextoSeguro()
  nombre!: string;

  @Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value))
  @IsString()
  @MaxLength(254)
  @IsEmail()
  correo!: string;

  @IsString()
  @Length(12, 128)
  contrasena!: string;

  @IsIn(ROLES_EQUIPO)
  rol!: RolEquipo;
}

@AlMenosUno(["nombre", "correo", "contrasena", "rol"], { message: "No hay cambios para guardar." })
export class EditarUsuarioDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @Length(2, 80)
  @TextoSeguro()
  nombre?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value))
  @IsString()
  @MaxLength(254)
  @IsEmail()
  correo?: string;

  @IsOptional()
  @IsString()
  @Length(12, 128)
  contrasena?: string;

  @IsOptional()
  @IsIn(ROLES_EQUIPO)
  rol?: RolEquipo;
}

export class CambiarEstadoUsuarioDto {
  @IsBoolean()
  activo!: boolean;
}

export class ConsultaRepartidoresDto {
  @IsOptional()
  @IsIn(["true", "false"])
  activos?: "true" | "false";
}

export class IdUsuarioParam {
  @Matches(/^[a-z0-9-]{1,64}$/)
  id!: string;
}

export interface UsuarioEquipoDto {
  id: string;
  nombre: string;
  correo: string;
  rol: RolEquipo;
  activo: boolean;
  creadoEn: string;
}

export interface RepartidorDto {
  id: string;
  nombre: string;
}
```

| Campo | Tipo y límites |
|---|---|
| `pagina` | entero ≥ 1, por defecto 1 |
| `tamano` | entero 1–50, por defecto 10 (la pantalla usa 10, `TAMANO_PAGINA_USUARIOS`) |
| `q` | `trim`, ≤ 80. Busca sin tildes ni mayúsculas en el nombre y como subcadena en el correo |
| `nombre` | `trim`, 2–80, sin `<`, `>` ni caracteres de control |
| `correo` | `trim` + minúsculas, correo válido, ≤ 254 |
| `contrasena` | 12–128 (`LONGITUD_MINIMA_CONTRASENA_NUEVA`), sin recortar |
| `rol` | `administrador` \| `cocinero` \| `repartidor` |
| `activo` | booleano JSON (no texto) |
| `activos` | `"true"` \| `"false"` (texto de la query) |
| `id` (ruta) | `^[a-z0-9-]{1,64}$` |
| `UsuarioEquipoDto.creadoEn` | ISO 8601 con zona |
| Respuestas | Nunca incluyen `hashContrasena`, `contrasena` ni `actualizadoEn` |

Notas:
- `@AlMenosUno` es un validador de clase propio (`shared/infrastructure/http/validators/al-menos-uno.validator.ts`). Su error sale en `campos._raiz`, igual que el `refine` sin `path` del contrato de la web.
- `@TextoSeguro` es el validador de la SPEC 02.
- Un `id` con formato inválido en la ruta responde 422 `VALIDACION` con `campos.id`, como el mock (`validarEntrada(esquemaId, id)`).

Ejemplo de `GET /admin/usuarios?pagina=1&tamano=10` con la semilla demo:

```json
{
  "items": [
    { "id": "019372a4-0000-7000-8000-000000000001", "nombre": "Ana Castillo", "correo": "administrador@ambrosia.com", "rol": "administrador", "activo": true, "creadoEn": "2026-11-27T13:00:00.000Z" },
    { "id": "019372a4-0000-7000-8000-000000000005", "nombre": "Hugo Vega", "correo": "repartidor3@ambrosia.com", "rol": "repartidor", "activo": true, "creadoEn": "2026-11-27T13:00:00.000Z" },
    { "id": "019372a4-0000-7000-8000-000000000004", "nombre": "Jorge Ruiz", "correo": "repartidor2@ambrosia.com", "rol": "repartidor", "activo": true, "creadoEn": "2026-11-27T13:00:00.000Z" },
    { "id": "019372a4-0000-7000-8000-000000000002", "nombre": "Luis Mendoza", "correo": "cocinero@ambrosia.com", "rol": "cocinero", "activo": true, "creadoEn": "2026-11-27T13:00:00.000Z" },
    { "id": "019372a4-0000-7000-8000-000000000003", "nombre": "Pedro Silva", "correo": "repartidor1@ambrosia.com", "rol": "repartidor", "activo": true, "creadoEn": "2026-11-27T13:00:00.000Z" }
  ],
  "total": 5,
  "pagina": 1,
  "tamano": 10
}
```

### 6.2 · Errores por endpoint

El orden es el de CEREBRO §5: 401 → 403 → 422 → 404/409/422.

| Endpoint | Caso | Respuesta |
|---|---|---|
| Todos | Sin sesión | 401 `NO_AUTENTICADO` (o `TOKEN_VENCIDO`) |
| Todos | Rol `cocinero`, `repartidor` o `cliente` | 403 `SIN_PERMISO` |
| Mutaciones | CSRF u `Origin` inválidos | 403 `CSRF_INVALIDO` |
| `GET /admin/usuarios` | `tamano` 0 o 51, `pagina` 0, `q` > 80 | 422 `VALIDACION` |
| `POST /admin/usuarios` | Campos inválidos (nombre de 1 carácter, correo mal escrito, contraseña de 11, rol desconocido, campo extra) | 422 `VALIDACION` con `campos.<campo>` |
| `POST /admin/usuarios` | Correo ya usado (sin distinguir mayúsculas) | 409 `CONFLICTO` "Ya existe un usuario con ese correo." con `campos.correo` |
| `PUT /admin/usuarios/{id}` | `id` con formato inválido | 422 `VALIDACION` con `campos.id` |
| `PUT /admin/usuarios/{id}` | Cuerpo `{}` | 422 `VALIDACION` con `campos._raiz = "No hay cambios para guardar."` |
| `PUT /admin/usuarios/{id}` | Usuario inexistente | 404 `NO_ENCONTRADO` "El usuario no existe." |
| `PUT /admin/usuarios/{id}` | Correo de otro usuario | 409 `CONFLICTO` con `campos.correo` |
| `PUT /admin/usuarios/{id}` | Cambiar el propio rol | 422 `REGLA_NEGOCIO` "No puedes cambiar tu propio rol." |
| `PUT /admin/usuarios/{id}` | Quitar el rol al último administrador activo | 422 `REGLA_NEGOCIO` "Debe quedar al menos un administrador activo." |
| `PATCH /admin/usuarios/{id}/estado` | `activo` ausente o no booleano | 422 `VALIDACION` con `campos.activo` |
| `PATCH /admin/usuarios/{id}/estado` | Usuario inexistente | 404 `NO_ENCONTRADO` |
| `PATCH /admin/usuarios/{id}/estado` | Desactivarse a sí mismo | 422 `REGLA_NEGOCIO` "No puedes desactivar tu propio usuario." |
| `PATCH /admin/usuarios/{id}/estado` | Desactivar al último administrador activo | 422 `REGLA_NEGOCIO` "Debe quedar al menos un administrador activo." |
| `GET /admin/repartidores` | `activos=si` | 422 `VALIDACION` con `campos.activos` |

## 7 · Infraestructura

### 7.1 · `PrismaUsuariosEquipoRepository` (`infrastructure/persistence/`)

Columnas de la lista y del DTO: `SELECT_USUARIO = { id: true, nombre: true, correo: true, rol: true, activo: true, creadoEn: true }`.

**`listar({ pagina, tamano, texto })`**

```ts
const filtro = texto
  ? {
      OR: [
        { nombreClave: { contains: escaparLike(texto) } },
        { correo: { contains: escaparLike(texto) } },
      ],
    }
  : {};
const [total, filas] = await prisma.$transaction([
  prisma.usuarioEquipo.count({ where: filtro }),
  prisma.usuarioEquipo.findMany({
    where: filtro,
    select: SELECT_USUARIO,
    orderBy: [{ nombreClave: "asc" }, { id: "asc" }],
    skip: (pagina - 1) * tamano,
    take: tamano,
  }),
]);
```

- `texto` ya llega normalizado con `normalizarClave` (sin tildes, minúsculas y espacios colapsados). El correo se guarda en minúsculas y sin tildes, así que la misma subcadena sirve para los dos campos, igual que el mock (`normalizarTexto(nombre).includes(texto) || correo.includes(texto)`).
- `escaparLike` antepone `\` a `\`, `%` y `_`, porque Prisma pasa `contains` a `LIKE '%…%'` sin escapar los comodines. La prueba §11.2 lo verifica. Si la versión de Prisma instalada ya los escapa, se quita `escaparLike` y la prueba lo detecta.
- Orden por `nombre_clave` (sin tildes), que equivale al `localeCompare(…, "es")` del mock para nombres españoles; `id` desempata. La tabla tiene decenas de filas, así que el ordenamiento en memoria de Postgres es trivial.

**`buscarParaEditar(id, tx)`**: `SELECT id, nombre, nombre_clave, correo, hash_contrasena, rol, activo, creado_en, actualizado_en FROM usuarios_equipo WHERE id = ${id}::uuid FOR UPDATE` con `$queryRaw`.
- Si `id` no es un UUID válido (por ejemplo `usuario-administrador`, que cumple el patrón de la web), se devuelve `null` sin consultar. Así no salta un error de conversión de Postgres.

**`contarAdministradoresActivos(tx)`**:

```sql
SELECT count(*)::int AS total
FROM (
  SELECT id FROM usuarios_equipo
  WHERE rol = 'administrador' AND activo = true
  FOR UPDATE
) bloqueados
```

Bloquea las filas de los administradores activos durante la transacción. Si dos administradores intentan desactivarse o degradarse entre sí a la vez, el segundo espera y luego ve el conteo real, así que nunca quedan cero administradores. Usa el índice `(rol, activo, nombre)`.

**`existeCorreo(correo, excluirId?, tx?)`**: `findFirst({ where: { correo, ...(excluirId ? { id: { not: excluirId } } : {}) }, select: { id: true } })`. Usa el índice único `correo`. Es una comprobación amable; la verdad es la restricción única, que se traduce de `P2002` a `CorreoEnUso`.

**`crear` y `guardar`**: `create` y `update` con `data` explícita:
- `nombre`, `nombreClave`, `correo`, `hashContrasena`, `rol`, `activo`;
- `creadoEn` solo en `create`;
- `actualizadoEn` desde `Reloj`, no con `@updatedAt`, para que las pruebas con `RelojFijo` sean deterministas. Prisma permite sobrescribirlo.

**`listarRepartidores({ soloActivos })`**:

```ts
prisma.usuarioEquipo.findMany({
  where: { rol: "repartidor", ...(soloActivos ? { activo: true } : {}) },
  select: { id: true, nombre: true },
  orderBy: [{ nombre: "asc" }, { id: "asc" }],
});
```

- Usa el índice `(rol, activo, nombre)`, también para el orden cuando `soloActivos`.
- No se pagina: la lista de repartidores es corta (< 50), y el contrato de la web espera un arreglo.

**`obtenerRepartidorActivo(id, tx?)`**: `SELECT id, nombre FROM usuarios_equipo WHERE id = ${id}::uuid AND rol = 'repartidor' AND activo = true FOR SHARE` con `tx`, o `findFirst` equivalente sin `tx`. Con un id que no es UUID devuelve `null`.

### 7.2 · Concurrencia

| Carrera | Defensa |
|---|---|
| Dos altas con el mismo correo | Restricción única `correo` → `P2002` → 409 |
| Dos administradores se desactivan entre sí | `FOR UPDATE` sobre los administradores activos (§7.1) |
| Desactivar al repartidor mientras se le asigna un pedido | `FOR UPDATE` del usuario (aquí) contra `FOR SHARE` de `obtenerRepartidorActivo` (SPEC 15) |
| Editar y desactivar a la vez | `FOR UPDATE` del usuario en los dos casos de uso |

### 7.3 · Controladores (`infrastructure/http/`)

| Archivo | Rutas |
|---|---|
| `usuarios-equipo.controller.ts` | `GET /admin/usuarios`, `POST /admin/usuarios` (`@HttpCode(201)`), `PUT /admin/usuarios/:id`, `PATCH /admin/usuarios/:id/estado` |
| `repartidores.controller.ts` | `GET /admin/repartidores` |

Presentadores (`usuarios-equipo.presenter.ts`):
- `aUsuarioEquipoDto`: `creadoEn.toISOString()`; nunca recibe el hash.
- `aRepartidorDto`.

Swagger documenta cada DTO con `@ApiProperty` y los errores de §6.2.

### 7.4 · Caché

No se cachea nada de este módulo:
- La lista de usuarios solo la ve el administrador y cambia con sus propias acciones.
- `GET /admin/repartidores` es una consulta indexada de pocas filas.

La única invalidación es la de la caché de sesiones, que hace `RevocadorSesiones` (SPEC 04 §7.4).

### 7.5 · Módulo Nest (`equipo.module.ts`)

- **Importa** `AutenticacionModule`, para recibir `REVOCADOR_SESIONES`. `AutenticacionModule` no importa `EquipoModule`, sino `EquipoCredencialesModule` (SPEC 04 §7.8), que no importa a nadie: no hay ciclo.
- **Proveedores** con `useFactory`:
  - `REPOSITORIO_USUARIOS_EQUIPO`
  - `CONSULTA_EQUIPO`
  - los cinco casos de uso
- **Exporta** `CONSULTA_EQUIPO`. `CREDENCIALES_EQUIPO` sigue en `EquipoCredencialesModule`, y `PrismaRepositorioUsuariosEquipo` y `PrismaCredencialesEquipo` comparten el mapeador `usuario-equipo.mapper.ts`.
- **Fronteras de ESLint**: `equipo` solo importa `modules/autenticacion/application/public/**`, y `pedidos` solo importará `modules/equipo/application/public/**`.

## 8 · Rendimiento

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 05 | Paginación | `GET /admin/usuarios` paginado (`tamano` ≤ 50) | E2E: `tamano=51` → 422; `tamano=2` → `items.length = 2`, `total = 5` |
| 16 | Paralelo | `count` y `findMany` en un solo `$transaction([...])` (una ida y vuelta) | Revisión; la traza muestra las dos consultas en la misma transacción |
| 17 | Índices | `(rol, activo, nombre)` para repartidores y administradores activos; `correo` único; `nombre_clave` | `EXPLAIN (ANALYZE, BUFFERS)` en la SPEC 18. Con < 100 filas Postgres puede preferir `Seq Scan`, que es correcto: se anota y no se fuerza el índice |
| 24 | Columnas necesarias | `SELECT_USUARIO` sin `hash_contrasena`; repartidores solo `id` y `nombre` | Prueba unitaria del repositorio que revisa el `select` y prueba e2e de que ninguna respuesta contiene `hash` |
| 25 | Pool | Argon2 se calcula fuera de la transacción (§5.3, §5.4) | Revisión: `hashear` se llama antes de `UnidadDeTrabajo.ejecutar` |
| 08 | Sin N+1 | Una consulta por lista | Prueba de integración que cuenta 2 consultas para la lista y 1 para repartidores |

## 9 · Seguridad

- **Roles**: solo `administrador` en los cinco endpoints. Cocinero y repartidor reciben 403, también en `GET /admin/repartidores`.
- **Anti-IDOR**: no aplica la propiedad del recurso, porque el administrador gestiona a todo el equipo. Las reglas de "uno mismo" usan `actor.id` de la sesión, nunca un dato del cuerpo.
- **Validación**: `whitelist` y `forbidNonWhitelisted`. Un campo extra (por ejemplo `activo` en `POST`, o `hashContrasena`) → 422.
- **Contraseñas**:
  - Argon2id (SPEC 04 §7.3), 12–128 caracteres.
  - Nunca salen en una respuesta, un log, la auditoría ni un evento. `contrasena` ya está en el `redact` de Pino.
- **Corte de acceso**: desactivar y cambiar rol, correo o contraseña revocan las sesiones del afectado en la misma transacción e invalidan la caché (SPEC 04 §5.6).
- **Unicidad del correo**: minúsculas y sin espacios antes de guardar y de comparar.
- **PII**: el correo del equipo no va a `auditoria`, `eventos_seguridad` ni outbox; basta el id.
- **Auditoría**: alta, edición, activación y desactivación, con `actorId` y `actorRol` del administrador.

## 10 · Uso en las webs

La conexión real se hace en la SPEC 20. Aquí solo se mapea. Todos los archivos son de `ambrosia-admin`.

| Endpoint | Archivo que lo consume | `// TODO:` que se resuelve |
|---|---|---|
| Los cuatro de usuarios | Nuevo `src/modulos/usuarios/infraestructura/http/repositorio-usuarios-http.ts` (mismo `mappers/mapeador-usuario.ts`: `aPaginaUsuarios`, `aUsuarioEquipo`) | `src/modulos/usuarios/infraestructura/fabrica-repositorio-usuarios.ts:6` "devolver crearRepositorioUsuariosHttp() (GET, POST, PUT y PATCH /admin/usuarios..., specs-backend/admin/BACKEND.md §2) cuando USAR_MOCKS sea false (SPEC 20)." |
| `GET /admin/usuarios?pagina=&tamano=&q=` | idem | `src/modulos/usuarios/infraestructura/mocks/repositorio-usuarios-mock.ts:15` "GET /admin/usuarios?pagina=&tamano=&q= (specs-backend/admin/BACKEND.md §2)." |
| `POST /admin/usuarios` | idem | `src/modulos/usuarios/infraestructura/mocks/repositorio-usuarios-mock.ts:28` "POST /admin/usuarios (specs-backend/admin/BACKEND.md §2)." |
| `PUT /admin/usuarios/{id}` | idem | `src/modulos/usuarios/infraestructura/mocks/repositorio-usuarios-mock.ts:33` "PUT /admin/usuarios/{id} (specs-backend/admin/BACKEND.md §2)." |
| `PATCH /admin/usuarios/{id}/estado` | idem | `src/modulos/usuarios/infraestructura/mocks/repositorio-usuarios-mock.ts:38` "PATCH /admin/usuarios/{id}/estado { activo } (specs-backend/admin/BACKEND.md §2)." |
| `GET /admin/usuarios` (lista real en lugar de la semilla) | Desaparece con `src/mock-server/` | `src/mock-server/seed.ts:12` (la parte de `GET /admin/usuarios`; la de `POST /admin/sesion` está en la SPEC 04) |
| `GET /admin/repartidores?activos=true` | Nuevo `src/modulos/entregas/infraestructura/http/repositorio-entregas-http.ts` (método `repartidoresActivos`, mapeador `aRepartidores`) | `src/modulos/entregas/infraestructura/mocks/repositorio-entregas-mock.ts:19` "GET /admin/repartidores?activos=true (specs-backend/admin/BACKEND.md §12)." (los demás TODO de ese archivo son de la SPEC 15) |

Notas para la SPEC 20:
- Contrato sin cambios: `UsuarioEquipoDto`, `CrearUsuarioDto`, `EditarUsuarioDto`, `CambiarEstadoUsuarioDto`, `ConsultaUsuariosDto` y `RepartidorDto` coinciden campo por campo con §6.1.
- El `id` deja de ser `usuario-administrador` y pasa a ser un UUID v7. Los dos cumplen `esquemaId`.
- `src/modulos/usuarios/componentes/hooks/use-usuarios.ts:38` y `:59` invalidan `["pedidos", "entregas", "repartidores"]` al editar o cambiar el estado. Hay que conservarlo, porque `GET /admin/repartidores` cambia con esas acciones.
- Si el administrador cambia su propia contraseña o su correo desde `/usuarios`, su sesión actual sigue abierta (§5.4). Si cambia la de otro usuario, ese usuario recibe 401 `NO_AUTENTICADO` en su siguiente petición y la web lo lleva a `/ingresar`.
- Las contraseñas de usuarios nuevos ya no "viven solo en memoria" (limitación del mock del admin): persisten y permiten ingresar.

## 11 · Pruebas

Semilla demo (SPEC 03 §7.2) y `RelojFijo("2026-11-27T15:00:00.000Z")`. El actor por defecto es Ana Castillo (administradora).

### 11.1 · Unitarias (dominio y casos de uso con fakes)

**Dominio**
- `NombreUsuario`:
  - `"  Ana   Castillo "` → `"Ana Castillo"` con clave `"ana castillo"`.
  - `"A"` → error.
  - `"<script>"` → error.
- `CorreoEquipo`: `" Ana@Ambrosia.COM "` → `"ana@ambrosia.com"`.
- `UsuarioEquipo.editar`:
  - Rol propio distinto → "No puedes cambiar tu propio rol.".
  - Rol propio igual → sin error y sin cambios.
  - Último administrador a cocinero → "Debe quedar al menos un administrador activo.".
  - Con 2 administradores activos → permitido.
  - Solo `nombre` igual al actual → `CambiosAplicados` vacío.
- `UsuarioEquipo.cambiarEstado`:
  - Desactivarse → "No puedes desactivar tu propio usuario.".
  - Desactivar al último administrador → error.
  - Desactivar a un administrador **inactivo** que era el único con ese rol → ya está inactivo, devuelve `false` sin error.
  - Activar a uno activo → `false`.

**Casos de uso**
- `CrearUsuarioUseCase`:
  - El fake de hasher se llama una vez, fuera de la `UnidadDeTrabajo` (el fake registra el orden de las llamadas).
  - El DTO devuelto no tiene `hashContrasena`.
  - Auditoría `usuario.creado` con `datos = { rol }`.
- `EditarUsuarioUseCase`:
  - Cambio de nombre → `RevocadorSesiones` no se llama.
  - Cambio de rol de Pedro a cocinero → `revocarDeUsuarioEquipo(pedro, "rol_cambiado", {})` y `ROL_CAMBIADO` con `{ rolAnterior: "repartidor", rolNuevo: "cocinero" }`.
  - Contraseña de Ana por ella misma → `conservarFamiliaId = actor.sesionId`.
  - Correo y contraseña a la vez → motivo `correo_cambiado`.
- `CambiarEstadoUsuarioUseCase`:
  - Desactivar a Hugo → revocador llamado con `usuario_desactivado` y `USUARIO_DESACTIVADO`.
  - Activarlo → sin revocador y auditoría `usuario.activado`.
- `ListarRepartidoresUseCase`:
  - `activos: "true"` → `soloActivos: true`.
  - Sin parámetro o con `"false"` → `soloActivos: false`.

### 11.2 · Integración (Testcontainers)

- `listar`:
  - `texto = "ana"` → Ana Castillo (por nombre), total 1.
  - `texto = "repartidor"` → 3 (por correo).
  - Con un usuario "José Núñez" creado en la prueba, `texto = "jose nunez"` → 1.
  - `texto = "%"` → 0 (comodín escapado).
  - Orden de la semilla: Ana Castillo, Hugo Vega, Jorge Ruiz, Luis Mendoza, Pedro Silva.
- `contarAdministradoresActivos`: con dos administradores activos A y B, dos transacciones concurrentes "A desactiva a B" y "B desactiva a A" → exactamente una confirma y la otra falla con `REGLA_NEGOCIO`. Siempre queda 1 administrador activo.
- `crear` concurrente con el mismo correo → una fila y un `CorreoEnUso`.
- `obtenerRepartidorActivo`:
  - Pedro → `{ id, nombre: "Pedro Silva" }`.
  - Luis (cocinero) → `null`.
  - Hugo desactivado → `null`.
  - `"usuario-administrador"` → `null`, sin error de Postgres.
- Conteo de consultas: `listar` = 2; `listarRepartidores` = 1.

### 11.3 · E2E (`test/e2e/equipo/usuarios.e2e-spec.ts`)

Peticiones con las cookies de Ana, `X-CSRF-Token` y `Origin: http://127.0.0.1:3005`.

1. `GET /admin/usuarios` → 200 con el JSON de §6.1 (5 usuarios, `total: 5`).
   - `?q=VEGA` → `[Hugo Vega]`.
   - `?q=ambrosia.com&tamano=2&pagina=3` → 1 ítem (Pedro Silva), `total: 5`.
   - `?tamano=51` → 422 con `campos.tamano`.
2. `POST /admin/usuarios` con `{ nombre: "María Torres", correo: " Maria.Torres@Ambrosia.com ", contrasena: "Clave-Segura-2026", rol: "cocinero" }`:
   - Responde 201 con `correo: "maria.torres@ambrosia.com"`, `activo: true` y `creadoEn: "2026-11-27T15:00:00.000Z"`.
   - La respuesta no tiene `contrasena` ni `hashContrasena`.
   - `POST /admin/sesion` con su correo y su contraseña → 200 con `rol: "cocinero"`.
3. Repetir el alta con `MARIA.TORRES@ambrosia.com` → 409 `CONFLICTO` con `campos.correo = "Ya existe un usuario con ese correo."`.
4. `POST` con `contrasena: "corta123456"` (11 caracteres) → 422 con `campos.contrasena`. Con `rol: "gerente"` → 422 con `campos.rol`. Con un campo extra `activo: false` → 422.
5. `PUT /admin/usuarios/{ana}` con `{ rol: "cocinero" }` → 422 "No puedes cambiar tu propio rol.".
6. Ana crea un segundo administrador B. B inicia sesión y cambia el rol de Ana a `cocinero` → 200 (había 2 administradores activos). B intenta `{ rol: "cocinero" }` sobre sí mismo → 422 "No puedes cambiar tu propio rol.".
7. `PUT /admin/usuarios/{pedro}` con `{}` → 422 con `campos._raiz = "No hay cambios para guardar."`. Con `{ correo: "cocinero@ambrosia.com" }` → 409. Con un id inexistente válido → 404 "El usuario no existe.". Con `id = "NO VALIDO"` → 422 con `campos.id`.
8. **Corte de acceso por rol**:
   - Pedro inicia sesión.
   - Ana cambia el rol de Pedro a `cocinero` → 200.
   - La siguiente petición de Pedro (`GET /admin/sesion` con sus cookies viejas) → 401 `NO_AUTENTICADO`.
   - Pedro vuelve a ingresar → 200 con `rol: "cocinero"`.
   - Hay un `ROL_CAMBIADO` en `eventos_seguridad`.
9. **Corte de acceso por contraseña**: Ana fija una contraseña nueva a Luis → las cookies viejas de Luis dan 401; la contraseña vieja da 401 `CREDENCIALES_INVALIDAS`; la nueva da 200.
10. **Contraseña propia**: Ana cambia su propia contraseña con `PUT /admin/usuarios/{ana}` → 200, y su sesión actual sigue con 200 en `GET /admin/sesion`.
11. **Desactivación**:
    - `PATCH /admin/usuarios/{hugo}/estado` con `{ activo: false }` → 200 con `activo: false`.
    - Las cookies de Hugo → 401 `NO_AUTENTICADO` en la siguiente petición.
    - `POST /admin/sesion` de Hugo con la contraseña correcta → 403 `USUARIO_INACTIVO`.
    - `GET /admin/repartidores?activos=true` → `[Jorge Ruiz, Pedro Silva]`.
    - `GET /admin/repartidores` → `[Hugo Vega, Jorge Ruiz, Pedro Silva]`.
    - Repetir el `PATCH` → 200 sin un nuevo `USUARIO_DESACTIVADO`.
12. `PATCH /admin/usuarios/{ana}/estado` con `{ activo: false }` → 422 "No puedes desactivar tu propio usuario.". Con `{ activo: "false" }` (texto) → 422 con `campos.activo`.
13. **Último administrador por concurrencia**: con exactamente dos administradores activos A y B, se envían en paralelo "A desactiva a B" y "B desactiva a A" → una responde 200 y la otra 422 "Debe quedar al menos un administrador activo." (o 401 si su sesión ya fue revocada por la primera). Siempre queda 1 administrador activo.

    Por API, la regla del último administrador solo se alcanza con concurrencia: quien actúa es un administrador activo, así que si el afectado es el único, es él mismo y salta antes la regla de "uno mismo". Por eso la regla se prueba también en §11.1 (dominio) y §11.2 (bloqueo `FOR UPDATE`).
14. **Roles**: las cookies de Luis (cocinero) en `GET /admin/usuarios` y en `GET /admin/repartidores` → 403 `SIN_PERMISO`. Las de Carlos (cliente) → 403.
15. **CSRF**: `POST /admin/usuarios` sin `X-CSRF-Token` → 403 `CSRF_INVALIDO`.
16. **Seguridad de las respuestas**: ninguna respuesta de este módulo contiene la subcadena `argon2`, y ninguna fila de `auditoria` ni de `eventos_seguridad` creada en la suite contiene `@` en `datos`.

## 12 · Criterios de aceptación

1. `pnpm verificar`, `pnpm test:integracion` y `pnpm test:e2e` en verde. Cobertura ≥ 90 % en `modules/equipo/domain` y `application`.
2. Los cinco endpoints responden con los DTO de §6.1, validables con los esquemas Zod de `ambrosia-admin/src/api/usuarios.contrato.ts` y `entregas.contrato.ts` (prueba de contrato: la respuesta pasa por `esquemaPaginaDe(esquemaUsuarioEquipoDto)` y `z.array(esquemaRepartidorDto)` copiados en `test/fixtures/contratos-admin.ts`).
3. El correo es único sin distinguir mayúsculas, y el conflicto responde 409 con `campos.correo`.
4. Nadie puede cambiar su propio rol ni desactivarse, y nunca quedan cero administradores activos, ni siquiera con peticiones concurrentes.
5. Desactivar, o cambiar el rol, el correo o la contraseña, corta las sesiones del afectado en su siguiente petición. Cambiar solo el nombre no las corta.
6. `q` encuentra "José" con "jose" y "repartidor1@…" con "repartidor1". La lista sale ordenada por nombre.
7. Ninguna respuesta, log, auditoría ni evento contiene contraseñas ni hashes.
8. `ConsultaEquipo.obtenerRepartidorActivo` está exportado por `EquipoModule` y devuelve `null` para un cocinero, un repartidor inactivo o un id inexistente.

## 13 · Supuestos y pendientes

- **Contraseña de 12–128** para usuarios nuevos o cambiados. El contrato anterior del admin la marcaba como "pendiente de confirmar" con el dueño; se adopta.
- **Desactivar a un repartidor con pedidos `en_camino`**: está permitido, como en el mock. Los pedidos quedan asignados a él y el administrador los ve en "Pedidos asignados" (SPEC 15). Si el dueño prefiere bloquearlo, se agrega una regla de `REGLA_NEGOCIO` en la SPEC 15 con un puerto de lectura de `pedidos`.
- **Orden por nombre**: la lista de usuarios ordena por `nombre_clave` (sin tildes) y la de repartidores por `nombre`, para aprovechar el índice `(rol, activo, nombre)`. Con nombres que empiezan con tilde (por ejemplo "Ángel"), el orden de repartidores depende de la colación de la base. Si se quiere el mismo criterio, el índice se cambia a `(rol, activo, nombre_clave)` en una migración de la SPEC 18.
- **Actualizado en**: `actualizado_en` se escribe con el puerto `Reloj`, sobrescribiendo `@updatedAt` de Prisma.
- **Primer administrador**: se crea con `pnpm admin:crear` (SPEC 03 §7.3), que usa `HasherArgon2` (SPEC 04 §7.3) y registra `USUARIO_CREADO` con `actorId = null`.
