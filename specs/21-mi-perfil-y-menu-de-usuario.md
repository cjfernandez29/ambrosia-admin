# SPEC 21 · Mi perfil y menú de usuario

> Estado: **implementada en mock** (24-nov-2026) · Depende de: 05, 17 · Guía: `specs/00-guia-specs.md` · Cerebro: §5, §10

## 1 · Objetivo

Cualquier miembro del equipo abre su menú de usuario (avatar + nombre + rol), entra a **Mi perfil** para ver sus datos y cambiar su contraseña, o **cierra sesión**.

## 2 · Alcance

**Entra:** menú de usuario en la barra superior y en el pie del menú lateral; "Cerrar sesión" justo debajo de la última sección del menú; ruta `/mi-perfil`; recurso `cuenta` (`PUT /admin/me/contrasena`); módulo `mi-perfil`; el rol `administrador` se muestra como "Administrador".
**No entra:** editar el nombre, el correo o el rol (lo hace un administrador en Usuarios y roles); recuperar la contraseña olvidada; foto de perfil.

## 3 · Roles

Los tres roles. `/mi-perfil` no es una sección del menú.

## 4 · Contrato de API (`src/api/cuenta.contrato.ts`)

- `CambiarContrasenaDto = { contrasenaActual 1–128, contrasenaNueva 12–128 distinta de la actual }`.
- `ENDPOINTS.cuenta.cambiarContrasena = PUT /admin/me/contrasena` → `204`.
- Los datos del perfil salen de la sesión (`GET /admin/sesion`).

## 5 · Servidor mock

`handlers/cuenta.ts` (`servidorMock.cuenta.cambiarContrasena`): sesión (401) → validación (422) → contraseña actual con `contrasenaCorrecta` (si falla, 422 `VALIDACION` con `campos.contrasenaActual`, nunca 401) → `registrarContrasena`. No agrega secciones a `db.ts`.

## 6 · Dominio

`dominio/cambio-contrasena.ts` (`esquemaCambioContrasena`, mínimo 12) y el puerto `RepositorioCuenta`.

## 7 · Aplicación

`cambiarContrasena(repositorio, entrada)` valida con `validarEntradaDeUsuario` y llama al puerto.

## 8 · Infraestructura

`mocks/repositorio-cuenta-mock.ts` (con `// TODO: PUT /admin/me/contrasena`) y `fabrica-repositorio-cuenta.ts`.

## 9 · Componentes y rutas

- `navegacion/menu-usuario.tsx`: botón con avatar, nombre y rol; abre un menú flotante (`Menu` de MUI, estilos en `styles/components/menu.ts`) con **Mi perfil** (`UserRound`) y **Cerrar sesión** (`LogOut`, pide confirmación). En celular solo muestra el avatar.
- Barra superior (por debajo de 1350 px; 56 px en celular y 64 px desde tablet): logo · menú de usuario · ☰. El botón muestra el nombre corto (`nombreCorto` en `shared/utils/short-name.ts`: 1–2 palabras igual, 3 → 1.ª y 2.ª, 4 o más → 1.ª y 3.ª) y el rol debajo a 13 px; alto mínimo `alturas.botonUsuarioAdmin` (52). Menú lateral (desde 1350 px): secciones · Cerrar sesión · pie con el menú de usuario (abre hacia arriba). Panel ☰: secciones · Cerrar sesión.
- `/mi-perfil`: tarjeta "Tus datos" (avatar, nombre, correo, rol) y tarjeta "Cambiar contraseña" (actual, nueva, repetir; ver/ocultar; aviso "Contraseña actualizada" y el formulario se limpia).

## 10 · Pruebas

Contrato, handler (401, 422, actual incorrecta, ingreso con la nueva), dominio, caso de uso con fake, adaptador mock, pantalla (datos, validación, error del servidor, éxito), permisos (`/mi-perfil` para los tres roles) y estructura (menú lateral en 1350 / 1536 px y ☰ en 1349 px; menú de usuario en 375 / 1280 / 1536 px, Cerrar sesión después de Configuración).

## 11 · Criterios de aceptación

- [x] El menú de usuario abre Mi perfil y Cerrar sesión en los cuatro tamaños.
- [x] Cerrar sesión aparece justo debajo de Configuración (administrador) en el menú lateral y en el panel ☰.
- [x] Cambiar la contraseña con la actual correcta permite ingresar solo con la nueva.
- [ ] Revisión visual en navegador a 375 / 768 / 1280 / 1536 px.

## 12 · Backend

`BACKEND.md` §14 · Cuenta propia.

## 13 · Supuestos y pendientes

- En el mock la contraseña nueva vive solo en memoria (se pierde al recargar, como en §2).
- El bloqueo por fallos de la contraseña actual queda como recomendación para el backend (no está en el mock).
