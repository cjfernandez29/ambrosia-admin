# SPEC 03 · Contrato de API y servidor mock

> Estado: **implementada** (21-nov-2026) · Depende de: 01 · Guía: `specs/00-guia-specs.md` · Cerebro: §2.1, §5

## 1 · Objetivo

Dejar la base del backend simulado del admin: contrato tipado (`src/api/`) y servidor mock (`src/mock-server/`) con base persistida, escenario `demo`, sesión, **permisos por rol** y reinicio.

## 2 · Alcance

**Entra:** `src/api/` (`error-api.ts`, `comun.contrato.ts`, `endpoints.ts` con prefijo `/admin`, `index.ts`), `src/mock-server/` (`db.ts`, `seed.ts` integrado, `scenarios.ts`, `utils.ts`, `reglas/permisos.ts`, `index.ts`), `USAR_MOCKS`.
**No entra:** recursos de negocio (cada uno llega con su spec).

## 3 · Contrato (`src/api/`)

- `error-api.ts`: como el frontend + códigos `SIN_PERMISO` (403) y `DEMASIADOS_INTENTOS` (429).
- `comun.contrato.ts`: `esquemaId`, `esquemaFechaIso`, `esquemaDiaIso`, `esquemaCentimos`, `esquemaKcal`, `esquemaGramos` (entero 0–5000), `esquemaConsultaPagina` (`pagina` ≥ 1, `tamano` 1–50), `esquemaPaginaDe(esquemaItem)` (`items`, `total`, `pagina`, `tamano`), `ROLES_EQUIPO` y `esquemaRolEquipoDto` (`administrador | cocinero | repartidor`).
- `endpoints.ts`: `PREFIJO_ADMIN = "/admin"` y `ENDPOINTS` (cada spec agrega lo suyo) con `// TODO:` de confirmación con el backend.
- Convención DTO igual al frontend: campos en español `camelCase`, fechas ISO, dinero en céntimos.

## 4 · Servidor mock

- `db.ts`: `esquemaDb = { version: 1, escenario, usuariosEquipo, sesion, intentosIngreso }`; cada spec agrega su sección. Clave `ambrosia-admin:servidor-mock:v1`. Se valida al leer y al escribir.
- `seed.ts`: `ROLES_EQUIPO` pasa a importarse de `@/api`; `USUARIOS_EQUIPO_DEMO` se mantiene. Las contraseñas solo existen en la semilla y nunca salen en una respuesta.
- `scenarios.ts`: `demo` (equipo completo, sin sesión).
- `reglas/permisos.ts`: `exigirSesion(db)` → 401 `NO_AUTENTICADO`; `exigirRol(db, roles)` → 403 `SIN_PERMISO`.
- `index.ts`: `servidorMock`, `reiniciarServidorMock("demo")`, `obtenerEscenarioActual()` y `// TODO:` de borrado al llegar el backend.

## 5 · Pruebas

`db` (persistencia, validación, datos corruptos), `scenarios`, `utils`, `permisos` (sin sesión, rol correcto, rol incorrecto), `error-api`, `comun.contrato` (paginación).

## 6 · Criterios de aceptación

- Ninguna respuesta del mock incluye `contrasena`.
- `reiniciarServidorMock()` deja la base en el escenario `demo`.

## 7 · Backend

`BACKEND.md` §1 (convenciones, errores, paginación, roles) y §2 (usuarios del equipo).

## 8 · Pendientes

- P6 (tercer repartidor) del cerebro. Código `AM-NNNN` y estados del cliente ya decididos (cerebro §12, decisiones 17–20).

## 9 · Implementación (21-nov-2026)

- `src/api/`: `error-api.ts` (más `CREDENCIALES_INVALIDAS` 401 y `USUARIO_INACTIVO` 403 de la SPEC 04), `comun.contrato.ts` (`esquemaConsultaPagina`, `esquemaPaginaDe`, `ROLES_EQUIPO`, `esquemaGramos`…), `endpoints.ts` (`PREFIJO_ADMIN`), `sesion.contrato.ts`, `index.ts`.
- `src/mock-server/`: `db.ts` (`usuariosEquipo` **sin contraseña**, `sesion`, `intentosIngreso`; correos e ids únicos), `scenarios.ts` (`demo`), `utils.ts`, `reglas/permisos.ts` (`exigirSesion`, `exigirRol`), `index.ts`. Las contraseñas siguen solo en `seed.ts`.
- `shared/infraestructura`: `ErrorAplicacion` conserva `campos`; nuevo `ErrorSinPermiso` (403 `SIN_PERMISO`); solo el 401 `NO_AUTENTICADO` se traduce a `ErrorNoAutenticado` (el que cierra la sesión).
- Criterios: [x] ninguna respuesta incluye `contrasena` · [x] `reiniciarServidorMock()` deja el escenario `demo` · [x] `pnpm verificar`, cobertura ≥ 90 % y `pnpm build` en verde.
