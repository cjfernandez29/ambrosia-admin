# BACKEND.md — lo que el backend de Ambrosía debe ofrecer a la web de administración

> **Documento vivo.** Se actualiza al cerrar cada spec (`specs/00-guia-specs.md` §5). Con él se construirá el backend.
> Backend: **el mismo backend de Ambrosía** que ya usa la web del cliente (`../ambrosia-frontend/src/api/README.md`). El admin agrega las rutas `/admin/...` y lee los datos que crea la app del cliente.
> Estado: **SPEC 01 a 05 cerradas (21-nov-2026)**; las SPEC 02 y 05 no agregan APIs. Las secciones marcadas _planificada_ son la propuesta de la spec y se confirman al implementarla.
> El contrato tipado vive en `src/api/` (DTO + Zod) y el servidor mock en `src/mock-server/` lo cumple: cada handler revisa sesión (401), rol (403), valida la entrada (422) y aplica las reglas antes de responder.

| §   | Recurso                | Spec   | Estado                                     |
| --- | ---------------------- | ------ | ------------------------------------------ |
| 1   | Convenciones comunes   | 01, 03 | **cerrada**                                |
| 2   | Usuarios del equipo    | 03, 17 | parcial (modelo, roles y semilla cerrados) |
| 3   | Sesión del equipo      | 04     | **cerrada**                                |
| 4   | Configuración          | 06     | _planificada_                              |
| 5   | Platos y calorías      | 07     | _planificada_                              |
| 6   | Menú del día           | 08     | _planificada_                              |
| 7   | Clientes               | 09     | _planificada_                              |
| 8   | Pedidos (admin)        | 10     | _planificada_                              |
| 9   | Pagos (admin)          | 11     | _planificada_                              |
| 10  | Cocina                 | 12     | _planificada_                              |
| 11  | Producción             | 13     | _planificada_                              |
| 12  | Entregas               | 14, 15 | _planificada_                              |
| 13  | Dashboard y contadores | 16     | _planificada_                              |

---

## 1 · Convenciones comunes

- JSON con campos en español `camelCase`; fechas ISO 8601 con zona; días `YYYY-MM-DD` en `America/Lima`; **dinero en céntimos enteros (PEN)**; kcal y gramos enteros; IDs `string`.
- Prefijo de las rutas del admin: **`/admin`**. Las rutas de la app del cliente (`/me/...`, `/menu/...`, `/pedidos`, `/config/...`) no cambian.
- Cuerpo de error: `{ estado, codigo, mensaje, campos? }` (`campos` es `Record<string, string>`; en un 422 de validación hay un mensaje por campo con la ruta en puntos, p. ej. `"direccion.calle"`, y `_raiz` si el error no tiene campo).
- Códigos comunes (`src/api/error-api.ts`):

  | Código                   | HTTP | Cuándo                                                                     |
  | ------------------------ | ---- | -------------------------------------------------------------------------- |
  | `NO_AUTENTICADO`         | 401  | sin sesión, sesión vencida o usuario desactivado después de ingresar       |
  | `CREDENCIALES_INVALIDAS` | 401  | solo en `POST /admin/sesion` (no dispara el cierre de sesión del frontend) |
  | `SIN_PERMISO`            | 403  | la sesión es válida pero el rol no puede usar el endpoint                  |
  | `USUARIO_INACTIVO`       | 403  | solo en `POST /admin/sesion`                                               |
  | `NO_ENCONTRADO`          | 404  | recurso inexistente o ajeno (el repartidor y pedidos no asignados)         |
  | `CONFLICTO`              | 409  | estado que ya cambió, duplicados                                           |
  | `VALIDACION`             | 422  | entrada inválida                                                           |
  | `REGLA_NEGOCIO`          | 422  | entrada válida que rompe una regla                                         |
  | `DEMASIADOS_INTENTOS`    | 429  | bloqueo por intentos; `campos.reintentarEn` (fecha ISO)                    |
  | `INTERNO`                | 500  | error inesperado                                                           |

  El frontend trata como "sesión terminada" **solo** el 401 con código `NO_AUTENTICADO`; los demás 401/403 se muestran en la pantalla que los pidió.

- Orden de las revisiones en cada endpoint: sesión (401) → rol (403) → validación (422) → reglas (404/409/422).
- Paginación: `?pagina=1&tamano=10` (enteros; `pagina ≥ 1`, `tamano` 1–50, por defecto 1 y 10) → `{ items, total, pagina, tamano }` con `items.length ≤ tamano`.
- Tipos comunes: IDs `^[a-z0-9-]{1,64}$`; fechas ISO con zona; días `YYYY-MM-DD`; céntimos, kcal (0–10 000) y gramos (0–5 000) enteros.
- Roles (`ROLES_EQUIPO`): `administrador`, `cocinero`, `repartidor`.
- Toda entrada se valida en el servidor; el frontend no es barrera.
- **Autorización en cada endpoint `/admin/...`** según la tabla de roles (§2). El repartidor solo accede a pedidos asignados a él (si no, 404).
- **Auditoría**: cada cambio de estado de pedido, confirmación o rechazo de pago, cambio de menú, plato, configuración o usuario guarda `usuarioId` y fecha.
- Cookies de sesión `HttpOnly; Secure; SameSite=Strict`; anti-CSRF con doble envío (`csrf_token` legible + cabecera `X-CSRF-Token`) en mutaciones; CORS solo para el origen del admin y de la web del cliente.

## 2 · Usuarios del equipo

Modelo `usuarios_equipo`:

| Campo                       | Tipo                                          | Notas                                    |
| --------------------------- | --------------------------------------------- | ---------------------------------------- |
| `id`                        | string                                        |                                          |
| `nombre`                    | string 2–80                                   |                                          |
| `correo`                    | email único, minúsculas                       | identifica al usuario y por tanto su rol |
| `hashContrasena`            | Argon2id                                      | nunca sale en una respuesta              |
| `rol`                       | `administrador` \| `cocinero` \| `repartidor` | **uno por usuario**                      |
| `activo`                    | boolean                                       | inactivo no puede ingresar               |
| `creadoEn`, `actualizadoEn` | fecha ISO                                     |                                          |

Permisos por rol:

| Rol             | Puede usar                                                                                                                   |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `administrador` | todo `/admin/...` (dashboard, pedidos, pagos, menú, platos, clientes, cocina, producción, entregas, usuarios, configuración) |
| `cocinero`      | `/admin/sesion`, `/admin/cocina/...`, `/admin/produccion`, `/admin/contadores` (solo `porPreparar`)                          |
| `repartidor`    | `/admin/sesion`, `/admin/mis-entregas/...`                                                                                   |

Rutas de la web por rol (las aplica el frontend con `PERMISOS_POR_ROL`; el backend repite la autorización en cada endpoint):

| Rol             | Pantalla inicial | Rutas de la web                                                                                                                                                                 |
| --------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `administrador` | `/dashboard`     | `/dashboard`, `/pedidos/*`, `/pagos`, `/menu-del-dia`, `/platos`, `/clientes/*`, `/suscripciones`, `/cocina`, `/asignar-entregas`, `/produccion`, `/usuarios`, `/configuracion` |
| `cocinero`      | `/cocina`        | `/cocina`, `/produccion`                                                                                                                                                        |
| `repartidor`    | `/mis-entregas`  | `/mis-entregas`                                                                                                                                                                 |

Semilla de demostración (solo mock, `src/mock-server/seed.ts`; **no existe en producción**): `administrador@ambrosia.com` (Ana Castillo), `cocinero@ambrosia.com` (Luis Mendoza), `repartidor1@ambrosia.com` (Pedro Silva), `repartidor2@ambrosia.com` (Jorge Ruiz), `repartidor3@ambrosia.com` (Hugo Vega, nombre provisional, pendiente P6); contraseña `12345`. En el mock la contraseña solo vive en la semilla: la base simulada (`localStorage`) guarda los usuarios **sin** contraseña.

Endpoints _planificados_ (SPEC 17): `GET /admin/usuarios?pagina=&q=`, `POST /admin/usuarios`, `PUT /admin/usuarios/{id}`, `PATCH /admin/usuarios/{id}/estado`, `GET /admin/repartidores?activos=true`. Reglas: correo único (409); no desactivar ni cambiar el rol del último administrador activo ni a uno mismo (422); desactivar invalida sus sesiones.

## 3 · Sesión del equipo — cerrada (SPEC 04)

Contrato: `src/api/sesion.contrato.ts`. Todos los roles usan estos endpoints.

| Método   | Ruta            | Entrada                  | Respuesta                          |
| -------- | --------------- | ------------------------ | ---------------------------------- |
| `POST`   | `/admin/sesion` | `{ correo, contrasena }` | `200 SesionDto` + cookie de sesión |
| `GET`    | `/admin/sesion` | —                        | `200 SesionDto` o 401              |
| `DELETE` | `/admin/sesion` | —                        | `204` (idempotente)                |

```ts
IniciarSesionDto = {
  correo: string /* trim + minúsculas, email ≤ 254 */,
  contrasena: string /* 1–128 */,
};
SesionDto = {
  usuario: {
    id,
    nombre /* 2–80 */,
    correo,
    rol: "administrador" | "cocinero" | "repartidor",
    iniciales /* 1–2 */,
  },
  expiraEn: fechaIso,
};
```

Reglas:

- El correo se normaliza (sin espacios, minúsculas) antes de buscar.
- Contraseña con **Argon2id** (`hashContrasena`); nunca sale en una respuesta ni en un log.
- Correo inexistente y contraseña incorrecta responden **el mismo** 401 `CREDENCIALES_INVALIDAS` "Correo o contraseña incorrectos." (no revela cuentas).
- `USUARIO_INACTIVO` (403) solo se responde si la contraseña es correcta; con contraseña mala el inactivo recibe el 401 genérico.
- **Bloqueo por correo**: 5 fallos seguidos (contraseña mala o correo inexistente) → bloqueado 15 min. El 5.º fallo ya responde 429 `DEMASIADOS_INTENTOS` con `campos.reintentarEn`. Durante el bloqueo **todo** intento con ese correo responde 429, aunque la contraseña sea correcta. Al vencer, el contador vuelve a 0. Un ingreso correcto borra el contador. Una entrada inválida (422) no cuenta como fallo. Se recomienda además un límite por IP.
- Sesión de **12 h** desde el ingreso, sin cierre por inactividad. `GET` responde 401 `NO_AUTENTICADO` si no hay sesión, si venció o si el usuario fue desactivado o borrado.
- Cookie `HttpOnly; Secure; SameSite=Strict; Path=/`; ningún token en el cuerpo. Anti-CSRF por doble envío en `POST`/`DELETE` (ver §1).
- Desactivar un usuario (SPEC 17) invalida sus sesiones.
- Auditoría: guardar ingresos correctos, fallidos y bloqueos (correo, fecha, IP).

## 4 · Configuración — _planificada (SPEC 06)_

`GET /admin/configuracion`; `PUT /admin/configuracion/pedidos` (`horaInicio`, `horaFin`, `entregaInmediataMin`); `PUT /admin/configuracion/franjas`; `PUT /admin/configuracion/zonas`; `PUT /admin/configuracion/metodos-pago`. Alimenta `GET /config/entrega` y `GET /pagos/datos` de la web del cliente. Pendientes P3 y P4.

## 5 · Platos y calorías — _planificada (SPEC 07)_

`GET /admin/platos?pagina=&categoria=&q=`, `GET /admin/platos/{id}`, `POST /admin/platos`, `PUT /admin/platos/{id}`, `POST /admin/platos/{id}/previa-porcion`. El backend calcula kcal y macros por componente y la porción en gramos para las kcal del almuerzo de cada cliente (manteniendo las kcal al intercambiar componentes).

## 6 · Menú del día — _planificada (SPEC 08)_

`GET /admin/menu-del-dia?dia=`, `POST /admin/menu-del-dia/{seccion}/platos`, `DELETE /admin/menu-del-dia/{seccion}/platos/{platoId}`, `PATCH /admin/menu-del-dia/{seccion}/platos/{platoId}`. Secciones: almuerzos, carbohidratos, ensaladas, bebidas. Alimenta `GET /menu/del-dia` del cliente (solo activos). Pendiente P8.

## 7 · Clientes — _planificada (SPEC 09)_

`GET /admin/clientes?pagina=&q=`, `GET /admin/clientes/{id}`, `GET /admin/clientes/{id}/pedidos`, `GET /admin/clientes/{id}/comentarios`. Datos de salud: solo `administrador`. Pendiente P7.

## 8 · Pedidos (admin) — _planificada (SPEC 10)_

`GET /admin/pedidos?dia=&estado=&q=&pagina=`, `GET /admin/pedidos/{id}`, `PATCH /admin/pedidos/{id}/estado`, `GET /admin/pedidos/contadores-por-estado`. Código `AM-NNNN` (el mismo de la web del cliente). Estados compartidos con la web del cliente: `recibido`, `en_cocina`, `en_camino`, `listo_para_recoger`, `entregado`. Campos nuevos en el pedido: `pago.estado` (`por_confirmar` | `confirmado` | `rechazado`), `listoEnCocinaEn` (fecha | null, solo delivery), `repartidorId`. Etapa del admin calculada (no se guarda): ver `CEREBRO.md` §12.1. 409 `TRANSICION_INVALIDA`.

## 9 · Pagos (admin) — _planificada (SPEC 11)_

`GET /admin/pagos/pendientes`, `POST /admin/pagos/{pedidoId}/confirmar`, `POST /admin/pagos/{pedidoId}/rechazar`, `GET /admin/pagos/confirmados?dia=&pagina=`. Captura con URL firmada de corta duración. 409 si el pago ya se resolvió. Confirmar → `pago.estado = confirmado`; rechazar → `pago.estado = rechazado` (el pedido sigue `recibido`) y avisar al cliente. **Cambio en la web del cliente:** nuevo endpoint para reenviar la captura de un pago rechazado (propuesta `POST /me/pedidos/{id}/comprobante`, multipart) que devuelve el pago a `por_confirmar`. Pendiente P5.

## 10 · Cocina — _planificada (SPEC 12)_

`GET /admin/cocina/pedidos?franja=`, `POST /admin/cocina/pedidos/{id}/empezar`, `POST /admin/cocina/pedidos/{id}/listo`, `GET /admin/cocina/pedidos/{id}/etiqueta`. Sin datos de pago ni montos en las respuestas.

## 11 · Producción — _planificada (SPEC 13)_

`GET /admin/produccion?dia=&plato=&pagina=` → porciones a preparar, preparadas y gramos por componente.

## 12 · Entregas — _planificada (SPEC 14, 15)_

Admin: `GET /admin/entregas/listos`, `POST /admin/entregas/{id}/entrega-directa`, `POST /admin/entregas/{id}/asignar`. Repartidor: `GET /admin/mis-entregas?dia=`, `POST /admin/mis-entregas/{id}/entregado` (solo pedidos asignados a él; si no, 404).

## 13 · Dashboard y contadores — _planificada (SPEC 16)_

`GET /admin/dashboard?dia=` (pedidos, entregados, ventas confirmadas, pagos por confirmar, por estado, por franja, platos más pedidos) y `GET /admin/contadores` (claves según el rol). Las insignias del menú (SPEC 05) ya esperan estas claves: `pagosPorConfirmar` (Pagos por confirmar), `porPreparar` (Cocina) y `listos` (Asignar entregas); el administrador recibe las tres y el cocinero solo `porPreparar`.
