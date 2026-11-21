# SPEC 04 · Autenticación e ingreso del equipo

> Estado: **implementada** (21-nov-2026) · Depende de: 02, 03 · Guía: `specs/00-guia-specs.md` · Cerebro: §5, §8 · Diseño: "Ingreso del equipo"

## 1 · Objetivo

Un miembro del equipo entra con su correo y contraseña; según su usuario queda con su rol y llega a su pantalla inicial. Las rutas quedan protegidas por sesión y por rol.

## 2 · Alcance

**Entra:** recurso `sesion` (contrato, handler, `db.sesion`, `db.intentosIngreso`), módulo `autenticacion`, `/ingresar`, `/` con redirección por rol, `RequiereSesion`, `RequiereInvitado`, `RequiereRol`, tabla `PERMISOS_POR_ROL`, aviso global de 401.
**No entra:** recuperar contraseña (decisión 8), cierre por inactividad (decisión 11), botones de demo por rol (decisión 3).

## 3 · Roles

Todos. Sin sesión solo existe `/ingresar`.

## 4 · Contrato (`src/api/sesion.contrato.ts`)

- `esquemaIniciarSesionDto = { correo: email ≤ 254 (minúsculas, sin espacios), contrasena: string 1–128 }`.
- `esquemaUsuarioSesionDto = { id, nombre, correo, rol, iniciales }`; `esquemaSesionDto = { usuario, expiraEn }`.
- Endpoints: `POST /admin/sesion`, `GET /admin/sesion`, `DELETE /admin/sesion`.
- Errores: 401 `CREDENCIALES_INVALIDAS` (mensaje genérico), 403 `USUARIO_INACTIVO`, 429 `DEMASIADOS_INTENTOS` (con `campos.reintentarEn`).

## 5 · Servidor mock

- `handlers/sesion.ts`: busca por correo normalizado; compara contraseña; usuario inactivo → 403; éxito → `db.sesion = { usuarioId, iniciadaEn, expiraEn: +12 h }`.
- `reglas/intentos-ingreso.ts`: 5 fallos seguidos por correo → bloqueado 15 min (`ahora()` inyectable); un ingreso correcto reinicia el contador. El bloqueo aplica aunque el correo no exista (no revela cuentas).
- `obtener` sin sesión o vencida → 401.
- `// TODO: POST /admin/sesion` en el adaptador mock.

## 6 · Dominio

`UsuarioSesion`, `Sesion`, `RolEquipo`, `CredencialesIngreso` (esquema Zod), `PERMISOS_POR_ROL` (rutas por rol y pantalla inicial: admin `/dashboard`, cocinero `/cocina`, repartidor `/mis-entregas`), `puedeVerRuta(rol, ruta)`, `rutaInicialDe(rol)`, `destinoSeguro(volver)` (solo rutas internas permitidas al rol), puerto `ProveedorSesion`.

## 7 · Aplicación

`iniciarSesion`, `cerrarSesion`, `obtenerSesionActual`.

## 8 · Infraestructura

Mapeador, `proveedor-sesion-mock.ts`, fábrica, `sesion.store.ts` (`ambrosia-admin:sesion:v1`, `skipHydration`, solo el usuario para mostrar; nunca la contraseña).

## 9 · Componentes y rutas

- `/ingresar` (`(publico)`, `RequiereInvitado`): columna izquierda con logo, "Pedidos, pagos y cocina en un solo lugar." resaltado, texto y tres viñetas del diseño, "Chiclayo · Solo para el equipo de Ambrosía"; derecha "Ingresar" con Correo, Contraseña (mostrar/ocultar) y "Entrar". **Sin** "¿Olvidaste tu contraseña?" ni "Demo: entrar como".
  - Celular: se oculta la columna izquierda; botón a todo el ancho.
  - Errores: resumen accesible (`role="alert"`), mensaje genérico, aviso de bloqueo con la hora de reintento (Lima). El campo contraseña se limpia tras cada intento.
- `/`: con sesión → `rutaInicialDe(rol)`; sin sesión → `/ingresar`.
- `RequiereRol roles={[...]}`: si el rol no puede ver la ruta, `router.replace(rutaInicialDe(rol))`.
- `?volver=` validado con `destinoSeguro`.

## 10 · Pruebas

Dominio (permisos, destino seguro), casos de uso con fakes, handler (correcto por cada rol, contraseña mala, correo inexistente, inactivo, bloqueo en el 5.º fallo, desbloqueo a los 15 min, sesión vencida), pantalla (validación, error genérico, bloqueo, redirección por rol), guardas.

## 11 · Criterios de aceptación

- `administrador@ambrosia.com` / `12345` → `/dashboard`; `cocinero@` → `/cocina`; `repartidorN@` → `/mis-entregas`.
- Un cocinero que escribe `/usuarios` vuelve a `/cocina`.
- La pantalla no menciona roles ni accesos de demo.

## 12 · Backend

`BACKEND.md` §3 Sesión: endpoints, cookie `HttpOnly; Secure; SameSite=Strict`, Argon2id, bloqueo, errores.

## 13 · Pendientes

Ninguno.

## 14 · Implementación (21-nov-2026)

- Dominio: `rol-equipo.ts`, `usuario-sesion.ts`, `sesion.ts` (`{ usuario, expiraEn }`), `credenciales-ingreso.ts`, `error-ingreso.ts` (`ErrorIngreso` con motivo `credenciales | inactivo | bloqueado` y `reintentarEn`), `permisos.ts` (`PERMISOS_POR_ROL`, `puedeVerRuta`, `rutaInicialDe`, `rolesQuePuedenVer`), `destino-seguro.ts`, puerto `ProveedorSesion`.
- Infraestructura: `mapeador-sesion.ts`, `mapeador-error-ingreso.ts` (traduce 401/403/429 del servidor a `ErrorIngreso`; lo reutilizará el adaptador `http/`), adaptador mock con `// TODO:` de cada endpoint, fábrica, `sesion.store.ts` (`ambrosia-admin:sesion:v1`).
- Servidor mock: `handlers/sesion.ts`, `reglas/intentos-ingreso.ts`, `reglas/credenciales.ts`. El 5.º fallo ya responde 429.
- Pantalla: `/ingresar` con `PanelBienvenida` (oculto en celular; ahí se muestra el logo sobre el formulario) y `FormularioIngreso` (RHF + Zod, ojo para mostrar/ocultar, `role="alert"`, la contraseña se limpia y recibe el foco tras cada intento fallido). `RequiereRol`, `RequiereSesion` (aviso "Tu sesión terminó" en el 401 global), `RequiereInvitado` y `/` con `RedireccionInicial`.
- Criterios: [x] cada correo llega a su pantalla inicial · [x] un cocinero en `/usuarios` vuelve a `/cocina` · [x] la pantalla no menciona roles ni accesos de demo.
