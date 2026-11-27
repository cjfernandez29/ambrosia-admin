# BACKEND.md — lo que el backend de Ambrosía debe ofrecer a la web de administración

> **Documento vivo.** Se actualiza al cerrar cada spec (`specs/00-guia-specs.md` §5). Con él se construirá el backend.
> Backend: **el mismo backend de Ambrosía** que ya usa la web del cliente (`../ambrosia-frontend/src/api/README.md`). El admin agrega las rutas `/admin/...` y lee los datos que crea la app del cliente.
> Estado: **SPEC 01 a 19 cerradas (21-nov-2026)** y **SPEC 21 cerrada en mock (24-nov-2026)**; la **SPEC 25 · Rendimiento (26-nov-2026)** agrega paginación, el endpoint de captura y los requisitos de §16; las SPEC 02, 05, 18 y 19 no agregan APIs. Todas las secciones coinciden con `src/api/`.
> El contrato tipado vive en `src/api/` (DTO + Zod) y el servidor mock en `src/mock-server/` lo cumple: cada handler revisa sesión (401), rol (403), valida la entrada (422) y aplica las reglas antes de responder.

| §   | Recurso                | Spec   | Estado      |
| --- | ---------------------- | ------ | ----------- |
| 1   | Convenciones comunes   | 01, 03 | **cerrada** |
| 2   | Usuarios del equipo    | 03, 17 | **cerrada** |
| 3   | Sesión del equipo      | 04     | **cerrada** |
| 4   | Configuración          | 06     | **cerrada** |
| 5   | Platos y calorías      | 07     | **cerrada** |
| 6   | Menú del día           | 08     | **cerrada** |
| 7   | Clientes               | 09     | **cerrada** |
| 8   | Pedidos (admin)        | 10     | **cerrada** |
| 9   | Pagos (admin)          | 11     | **cerrada** |
| 10  | Cocina                 | 12     | **cerrada** |
| 11  | Producción             | 13     | **cerrada** |
| 12  | Entregas               | 14, 15 | **cerrada** |
| 13  | Dashboard y contadores | 16     | **cerrada** |
| 14  | Cuenta propia          | 21     | **cerrada** |
| 15  | Pedidos asignados      | 22     | **cerrada** |
| 16  | Rendimiento            | 25     | **requisitos** |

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
  | `TRANSICION_INVALIDA`    | 409  | cambio de estado de pedido no permitido (§8)                               |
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
| `cocinero`      | `/admin/sesion`, `/admin/me/...`, `/admin/cocina/...`, `/admin/produccion`, `/admin/contadores` (solo `porPreparar`)         |
| `repartidor`    | `/admin/sesion`, `/admin/me/...`, `/admin/mis-entregas/...`                                                                  |

Rutas de la web por rol (las aplica el frontend con `PERMISOS_POR_ROL`; el backend repite la autorización en cada endpoint):

| Rol             | Pantalla inicial | Rutas de la web                                                                                                                                                                               |
| --------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `administrador` | `/dashboard`     | `/dashboard`, `/pedidos/*`, `/pagos`, `/menu-del-dia`, `/platos`, `/clientes/*`, `/suscripciones`, `/cocina`, `/asignar-entregas`, `/produccion`, `/usuarios`, `/configuracion`, `/mi-perfil` |
| `cocinero`      | `/cocina`        | `/cocina`, `/produccion`, `/mi-perfil`                                                                                                                                                        |
| `repartidor`    | `/mis-entregas`  | `/mis-entregas`, `/mi-perfil`                                                                                                                                                                 |

Semilla de demostración (solo mock, `src/mock-server/seed.ts`; **no existe en producción**): `administrador@ambrosia.com` (Ana Castillo), `cocinero@ambrosia.com` (Luis Mendoza), `repartidor1@ambrosia.com` (Pedro Silva), `repartidor2@ambrosia.com` (Jorge Ruiz), `repartidor3@ambrosia.com` (Hugo Vega, nombre provisional, pendiente P6); contraseña `12345`. En el mock la contraseña solo vive en la semilla: la base simulada (`localStorage`) guarda los usuarios **sin** contraseña.

### Endpoints de usuarios — cerrados (SPEC 17)

Contrato: `src/api/usuarios.contrato.ts`. Solo `administrador`.

| Método  | Ruta                          | Entrada                                   | Respuesta                      |
| ------- | ----------------------------- | ----------------------------------------- | ------------------------------ |
| `GET`   | `/admin/usuarios`             | `?pagina=&tamano=&q=`                     | `200 Pagina<UsuarioEquipoDto>` |
| `POST`  | `/admin/usuarios`             | `{ nombre, correo, contrasena, rol }`     | `201 UsuarioEquipoDto`         |
| `PUT`   | `/admin/usuarios/{id}`        | `{ nombre?, correo?, contrasena?, rol? }` | `200 UsuarioEquipoDto`         |
| `PATCH` | `/admin/usuarios/{id}/estado` | `{ activo }`                              | `200 UsuarioEquipoDto`         |

`GET /admin/repartidores?activos=true` está en §12.

```ts
UsuarioEquipoDto = { id, nombre /* 2–80 */, correo, rol, activo, creadoEn }; // nunca la contraseña ni el hash
```

Reglas:

- **Correo único** sin distinguir mayúsculas: se guarda en minúsculas y sin espacios (409 `CONFLICTO`, `campos.correo`).
- **Contraseña de usuarios nuevos o cambiada: 12–128 caracteres** (política propuesta por la spec; pendiente de confirmar). Se guarda con Argon2id y **no sale en ninguna respuesta, log ni auditoría**. Los usuarios de demostración con `12345` existen solo en el mock.
- `PUT` es parcial: solo cambian los campos enviados; al menos uno (si no, 422). Editar no cierra sesiones salvo que cambie la contraseña, el rol o el correo (ahí conviene invalidarlas).
- **No se puede cambiar el rol ni desactivarse a uno mismo, ni desactivar o quitar el rol al último administrador activo** (422 `REGLA_NEGOCIO`). Los usuarios no se borran: se desactivan; un usuario inactivo no puede ingresar (403 `USUARIO_INACTIVO`, §3) y **desactivar invalida sus sesiones**.
- `GET` ordena por nombre; `q` busca en nombre (sin tildes) y correo; `tamano` máximo 50 (la pantalla usa 10).
- Auditoría: `usuarioId` y fecha de cada alta, edición y cambio de estado.
- En el mock, las contraseñas de usuarios nuevos solo viven en memoria: tras recargar la página esos usuarios no pueden ingresar (la semilla conserva `12345`).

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

## 4 · Configuración — cerrada (SPEC 06, ampliada en SPEC 23)

Contrato: `src/api/configuracion.contrato.ts`. Solo `administrador` (403 `SIN_PERMISO` para los demás). Alimenta `GET /config/entrega` y `GET /pagos/datos` de la web del cliente.

| Método | Ruta                                 | Entrada                                  | Respuesta              |
| ------ | ------------------------------------ | ---------------------------------------- | ---------------------- |
| `GET`  | `/admin/configuracion`               | —                                        | `200 ConfiguracionDto` |
| `PUT`  | `/admin/configuracion/pedidos`       | `HorarioPedidosDto`                      | `200 ConfiguracionDto` |
| `PUT`  | `/admin/configuracion/franjas`       | `{ franjas: FranjaEntrada[] }`           | `200 ConfiguracionDto` |
| `PUT`  | `/admin/configuracion/zonas`         | `{ zonas: ZonaEntrada[] }`               | `200 ConfiguracionDto` |
| `PUT`  | `/admin/configuracion/puntos-recojo` | `{ puntosRecojo: PuntoRecojoEntrada[] }` | `200 ConfiguracionDto` |
| `PUT`  | `/admin/configuracion/metodos-pago`  | `{ metodosPago: MetodoPagoEntrada[] }`   | `200 ConfiguracionDto` |

```ts
ConfiguracionDto = {
  pedidos: { horaInicio: "HH:mm", horaFin: "HH:mm", entregaInmediataMin: "25-35" | "35-45" | "45-60" },
  franjas: { id, inicio: "HH:mm", fin: "HH:mm", activa }[],
  zonas: { id, nombre /* 2–60 */, costoCentimos /* 0–5000 */, activa }[],
  puntosRecojo: { id, nombre /* 2–60 */, direccion /* 2–160 */, estado: "activo" | "proximamente" }[],
  metodosPago: { id, nombre /* 2–40 */, nota /* ≤ 160 */, activo }[],
}
// *Entrada = el mismo objeto con `id` opcional: sin id es un elemento nuevo.
```

Reglas (422 `VALIDACION` con `campos` por ruta, p. ej. `horaFin`, `0.costoCentimos`, `1.fin`, `franjas`):

- Cada `PUT` de lista **reemplaza la lista completa** de su bloque: los elementos sin `id` se crean (el servidor asigna el id), los que traen `id` se actualizan y los guardados que no vienen se borran. Devuelve la configuración completa.
- Un `id` enviado que no existe responde 422 (en el mock se acepta tal cual).
- `horaFin` posterior a `horaInicio`; cada franja termina después de empezar; sin dos franjas con el mismo horario. Las franjas se guardan ordenadas por `inicio`.
- Al menos **una franja activa**, **un método de pago activo**, **una zona** y **un punto de recojo**.
- Sin ids repetidos ni nombres repetidos (sin distinguir mayúsculas ni espacios) en zonas, puntos de recojo y métodos de pago.
- Máximos: 12 franjas, 20 zonas, 10 puntos de recojo, 10 métodos de pago.
- Costo de cada zona entero entre 0 y 5000 céntimos.
- Los métodos de pago ya **no son una lista cerrada** (`id` libre). Todos se pagan con captura y los confirma el administrador.
- Borrar una franja, zona, punto o método no debe romper pedidos existentes: el pedido guarda una copia del nombre (y del costo de envío). Decidir si se bloquea el borrado con pedidos de hoy.
- El método de pago del pedido (`PedidoAdminDto.pago.metodo`, §8) hoy es `"yape" | "plin" | "transferencia"`; con métodos libres debe pasar a `{ id, nombre }` (SPEC 20).
- Auditoría: guardar `usuarioId` y fecha de cada cambio.
- La web del cliente debe leer de aquí el horario (hoy fijo en 11:00), las franjas activas, el costo de cada zona, los puntos de recojo activos y los métodos de pago activos.
- Ya no existe un endpoint de reinicio de datos de demostración (se quitó en la SPEC 23).

Pendientes del cerebro: P3 (horario 11:00, "Inmediata" y franja 2:00–2:30), P4 (zonas y montos reales) y la dirección real del local. La semilla del mock usa montos de ejemplo.

## 5 · Platos y calorías — cerrada (SPEC 07, rehecha en SPEC 24)

Contrato: `src/api/platos.contrato.ts`. Solo `administrador` (los demás reciben 403 `SIN_PERMISO`). Es la fuente de `GET /menu/del-dia` de la web del cliente.

| Método   | Ruta                             | Entrada                          | Respuesta                      |
| -------- | -------------------------------- | -------------------------------- | ------------------------------ |
| `GET`    | `/admin/platos`                  | `?pagina=&tamano=&categoria=&q=` | `200 Pagina<PlatoCatalogoDto>` |
| `GET`    | `/admin/platos/{id}`             | —                                | `200 PlatoCatalogoDto` o 404   |
| `GET`    | `/admin/platos/siguiente-codigo` | —                                | `200 { codigo }`               |
| `POST`   | `/admin/platos`                  | `GuardarPlatoDto`                | `201 PlatoCatalogoDto`         |
| `PUT`    | `/admin/platos/{id}`             | `GuardarPlatoDto` (reemplaza)    | `200 PlatoCatalogoDto`         |
| `DELETE` | `/admin/platos/{id}`             | —                                | `204`                          |
| `GET`    | `/admin/categorias-plato`        | —                                | `200 CategoriaPlatoDto[]`      |
| `POST`   | `/admin/categorias-plato`        | `{ nombre, unidad }`             | `201 CategoriaPlatoDto`        |
| `PUT`    | `/admin/categorias-plato/{id}`   | `{ nombre, unidad }`             | `200 CategoriaPlatoDto`        |
| `DELETE` | `/admin/categorias-plato/{id}`   | —                                | `204`                          |

```ts
CategoriaPlatoDto = {
  id /* slug del nombre */,
  nombre /* 2–40 */,
  unidad: "g" | "ml",
  base: boolean,
};
GuardarPlatoDto = {
  nombre /* 2–80 */,
  servicio: "almuerzo",
  categoria /* id de CategoriaPlatoDto */,
  precioCentimos /* 1–100000, precio por 100 g o 100 ml, o por porción si porcionFija */,
  porcionFija /* opcional, null por defecto; entero 1–5000 en la unidad de la categoría */,
  proteinaG,
  carbohidratosG,
  grasaG /* por 100 g o 100 ml; 0–100, un decimal; suma ≤ 100 */,
};
PlatoCatalogoDto = {
  id,
  codigo /* PLA001… correlativo */,
  nombre,
  categoria,
  servicio: "almuerzo",
  cantidadBase: 100,
  unidad: "g" | "ml" /* la de su categoría */,
  precioCentimos,
  porcionFija: number | null,
  totales: { kcal, proteinaG, carbohidratosG, grasaG, proteinaKcal, carbohidratosKcal, grasaKcal },
};
```

Reglas:

- **Todo se expresa por 100 g** (por 100 ml en categorías con `unidad = "ml"`, como Bebidas). `cantidadBase` siempre es 100 y el precio es el de esa base.
- **Porción fija** (25-nov-2026): si `porcionFija` no es `null`, el plato se vende en esa porción exacta y `precioCentimos` es el precio **de la porción**; los macros siguen siendo por 100. Las ensaladas son dos ítems con porción fija: **Ensalada mediana** 150 g S/ 3.00 y **Ensalada grande** 300 g S/ 5.00. La web del cliente ofrece esas dos opciones (o ninguna).
- Kcal las calcula el servidor: `proteinaKcal = round(proteinaG × 4)`, `carbohidratosKcal = round(carbohidratosG × 4)`, `grasaKcal = round(grasaG × 9)`, `kcal` = suma de las tres.
- Categorías base, fijas y sin borrar: `plato` (se muestra «Menú», g), `carbohidrato` (g), `ensalada` (g), `bebida` (ml). **No hay postres.** El administrador crea más desde el Menú del día; el `id` sale del nombre sin tildes ni símbolos. Nombre repetido → 409 `CONFLICTO` (`campos.nombre`); máximo 30 categorías.
- **Editar categoría** (`PUT /admin/categorias-plato/{id}`): cambia el nombre; el `id` no cambia. Las base solo se renombran. La unidad solo cambia en categorías no base y sin platos → si no, 422 `REGLA_NEGOCIO` (`campos.unidad`). Nombre repetido con otra categoría → 409 `CONFLICTO`; id inexistente → 404.
- **Eliminar categoría** (`DELETE /admin/categorias-plato/{id}`): base → 422 `REGLA_NEGOCIO`; con platos en el catálogo → 409 `CONFLICTO`; inexistente → 404. Al eliminar se borra su sección de todos los menús del día.
- **Eliminar plato** (`DELETE /admin/platos/{id}`): si el plato está en el menú de hoy o de un día futuro → 409 `CONFLICTO` (hay que quitarlo del menú primero); inexistente → 404. Los pedidos ya hechos no cambian (guardan nombre y gramos). Recomendado: borrado lógico para conservar auditoría.
- `categoria` del plato debe existir → si no, 422 `REGLA_NEGOCIO` (`campos.categoria`). `unidad` se copia de la categoría.
- `codigo` correlativo `PLA` + 3 dígitos, nunca se reutiliza ni cambia al editar. `GET /admin/platos/siguiente-codigo` lo muestra en «Crear plato» antes de guardar; el definitivo lo asigna `POST`.
- Nombre único por categoría, sin distinguir mayúsculas ni tildes (409 `CONFLICTO`, `campos.nombre`).
- `GET` ordena por `codigo`; `q` busca en nombre y código sin tildes ni mayúsculas; `tamano` máximo 50.
- Se quitaron componentes por ingrediente, intercambios, ingredientes, alérgenos y `POST /admin/platos/previa` (SPEC 24).
- Auditoría: `usuarioId` y fecha de cada alta, edición o eliminación (platos y categorías). Sin fotos de platos (fuera de alcance).

Pendiente de confirmar: cómo calcula la web del cliente la porción con platos por 100 g (antes escalaba los componentes). Las categorías nuevas todavía no llegan a pedidos, cocina ni producción (sus contratos tienen campos fijos plato/carbohidrato/ensalada/bebida).

## 6 · Menú del día — cerrada (SPEC 08, secciones dinámicas en SPEC 24)

Contrato: `src/api/menu-del-dia.contrato.ts`. Solo `administrador`. Alimenta `GET /menu/del-dia` de la web del cliente (solo los platos con `activo = true`; los agotados se muestran como no disponibles).

| Método   | Ruta                                                  | Entrada              | Respuesta                |
| -------- | ----------------------------------------------------- | -------------------- | ------------------------ |
| `GET`    | `/admin/menu-del-dia?dia=`                            | `dia` opcional (hoy) | `200 MenuDelDiaAdminDto` |
| `POST`   | `/admin/menu-del-dia/{seccion}/platos`                | `{ platoId, dia? }`  | `200 MenuDelDiaAdminDto` |
| `DELETE` | `/admin/menu-del-dia/{seccion}/platos/{platoId}?dia=` | —                    | `200 MenuDelDiaAdminDto` |
| `PATCH`  | `/admin/menu-del-dia/{seccion}/platos/{platoId}`      | `{ activo, dia? }`   | `200 MenuDelDiaAdminDto` |

```ts
MenuDelDiaAdminDto = { dia: "YYYY-MM-DD", secciones: {
  id /* = id de la categoría */, nombre, nota, categoria, unidad: "g" | "ml",
  platos: { platoId, nombre, kcal, precioCentimos, porcionFija: number | null, activo }[] }[] }
```

Reglas:

- **Una sección por categoría de plato** (§5), en el orden de las categorías, aunque estén vacías. El `nombre` de cada sección es el de su categoría (también en las base, para que el renombrado se vea); la `nota` de las base es fija y la de las nuevas se arma con su unidad. Crear una categoría agrega su sección vacía; editarla la renombra; eliminarla la quita (§5).
- El plato debe ser de la categoría de la sección → si no, 422 `REGLA_NEGOCIO`; plato ya en la sección → 409 `CONFLICTO`; sección, plato o plato fuera del menú → 404; máximo 30 platos por sección.
- Agregar deja el plato `activo = true`. Quitar no borra el plato del catálogo.
- `nombre`, `kcal` (por 100 g/ml), `precioCentimos` (por 100 g/ml, o por porción si hay `porcionFija`) y `porcionFija` salen del catálogo (§5): si el plato se edita, el menú lo refleja. La sección Ensaladas trae «Ensalada mediana» (150 g, S/ 3.00) y «Ensalada grande» (300 g, S/ 5.00).
- Cada cambio es **inmediato** (no hay botón Publicar; pendiente P8). `dia` por defecto = hoy en `America/Lima`; las pantallas solo editan hoy.
- Auditoría: `usuarioId` y fecha de cada cambio.

## 7 · Clientes — cerrada (SPEC 09)

Contrato: `src/api/clientes.contrato.ts`. Solo `administrador` (nutricionista). **Solo lectura**: lee lo que crea la web del cliente (perfil, plan, control diario y pedidos). Datos de salud (Ley N.° 29733): nada de ellos viaja en URLs salvo el `id`, y el frontend limpia la caché al cerrar sesión.

| Método | Ruta                               | Entrada               | Respuesta                          |
| ------ | ---------------------------------- | --------------------- | ---------------------------------- |
| `GET`  | `/admin/clientes`                  | `?pagina=&tamano=&q=` | `200 Pagina<ClienteResumenDto>`    |
| `GET`  | `/admin/clientes/{id}`             | —                     | `200 ClienteFichaDto` o 404        |
| `GET`  | `/admin/clientes/{id}/pedidos`     | `?pagina=&tamano=`    | `200 Pagina<PedidoHistorialDto>`   |
| `GET`  | `/admin/clientes/{id}/comentarios` | `?pagina=&tamano=`    | `200 Pagina<ComentarioClienteDto>` |

```ts
ClienteResumenDto = { id, nombre, registradoEn, edad, imc /* 1 decimal */,
  objetivo: "bajar_peso" | "mantener_peso" | "subir_peso", ultimoPedidoEn: fechaIso | null,
  controlHoy: { hecho: boolean, almuerzoKcal: number | null } }
ClienteFichaDto = ClienteResumenDto & { sexo: "femenino" | "masculino", tallaCm, pesoKg,
  comidasPorDia, alergias: string[], noMeGusta: string[] }
ComentarioClienteDto = { fecha: fechaIso, texto /* ≤ 500 */ }
PedidoHistorialDto = { codigo /* AM-NNNN */, plato, fecha: fechaIso, totalCentimos }
```

Reglas:

- `GET /admin/clientes` ordena por `registradoEn` descendente; `q` busca en el nombre sin tildes ni mayúsculas; `tamano` máximo 50 (la pantalla usa 10).
- `imc = round(pesoKg / (tallaCm / 100)², 1 decimal)` lo calcula el servidor; `edad` se calcula con la fecha de nacimiento del perfil.
- `controlHoy` sale del Control Diario Calórico del día en `America/Lima`; `almuerzoKcal` es las kcal del almuerzo que el cliente fijó hoy (null si no hizo el control).
- La ficha **no** incluye comentarios ni historial: se piden aparte con paginación (la pantalla usa `tamano=5` y un botón «Ver más» que pide la página siguiente). Ambos vienen del más nuevo al más antiguo.
- `alergias` y `noMeGusta` se devuelven tal como los guardó el cliente en su perfil.
- `{id}` inexistente → 404 `NO_ENCONTRADO`; id con formato inválido → 422.
- Auditoría: registrar quién consultó fichas de clientes (datos de salud).

Pendiente P7 del cerebro: origen de los comentarios (hoy semilla de solo lectura) y si el administrador puede escribirlos.

## 8 · Pedidos (admin) — cerrada (SPEC 10)

Contrato: `src/api/pedidos-admin.contrato.ts`. Núcleo compartido por las secciones 9 a 13. Lista y detalle: solo `administrador`. El código es `AM-NNNN` (el mismo de la web del cliente).

| Método  | Ruta                                   | Entrada                            | Respuesta                    |
| ------- | -------------------------------------- | ---------------------------------- | ---------------------------- |
| `GET`   | `/admin/pedidos`                       | `?dia=&estado=&q=&pagina=&tamano=` | `200 Pagina<PedidoAdminDto>` |
| `GET`   | `/admin/pedidos/{id}`                  | —                                  | `200 PedidoAdminDto` o 404   |
| `PATCH` | `/admin/pedidos/{id}/estado`           | `{ estado }`                       | `200 PedidoAdminDto`         |
| `GET`   | `/admin/pedidos/contadores-por-estado` | `?dia=`                            | `200 ContadoresPorEtapaDto`  |

```ts
PedidoAdminDto = { id, codigo, dia, creadoEn,
  cliente: { id, nombre, telefono },
  alergias: string[], nota: string | null,
  plato: { nombre, gramos, carbohidrato: { nombre, gramos },
           bebida: { nombre, gramos /* ml */ } | null, ensalada: { nombre, gramos } | null,
           cubiertos: boolean, extras: string[] },
  tipoEntrega: "delivery" | "recojo", franja: string /* "Inmediata" o "12:30 – 1:00" */,
  direccion: string | null, referencia: string | null,
  repartidor: { id, nombre } | null,
  pago: { metodo: "yape" | "plin" | "transferencia", montoCentimos,
          estado: "por_confirmar" | "confirmado" | "rechazado" } /* sin captura (SPEC 25) */,
  estado: "recibido" | "en_cocina" | "en_camino" | "listo_para_recoger" | "entregado",
  listoEnCocinaEn: fechaIso | null, totalCentimos,
  historialEstados: { estado, en: fechaIso, usuarioId: string | null }[] }
ContadoresPorEtapaDto = { dia, total, porEtapa: { etapa, cantidad }[] /* las 7 etapas, siempre */ }
```

Reglas:

- **Los gramos llegan calculados por el servidor** (porción según las kcal del almuerzo del cliente, §5). El admin nunca los recalcula. `bebida.gramos` son mililitros. Se agregó `{ nombre, gramos }` a ensalada y bebida (la spec decía solo el nombre) para sumar la producción del día (§11). La bebida por defecto es de **250 ml**; la ensalada es «Ensalada mediana» (150 g) o «Ensalada grande» (300 g). El detalle muestra «Ninguno · 0 ml» / «Ninguno · 0 g» cuando vienen `null`.
- **Etapa** (no se guarda; ver `CEREBRO.md` §12.1): `recibido` + pago `por_confirmar` → `pago_por_confirmar`; + `rechazado` → `pago_rechazado`; + `confirmado` → `por_preparar`; `en_cocina` sin `listoEnCocinaEn` → `en_cocina`; `en_cocina` con `listoEnCocinaEn` o `listo_para_recoger` → `listo_para_entregar`; `en_camino`; `entregado`.
- `?estado=` en la lista y en las URLs de la web (`/pedidos?estado=en_cocina`) es **una etapa**, no un estado de la web del cliente. Valores: `pago_por_confirmar`, `pago_rechazado`, `por_preparar`, `en_cocina`, `listo_para_entregar`, `en_camino`, `entregado`. `dia` por defecto = hoy en `America/Lima`. `q` busca en código y nombre del cliente (sin tildes ni mayúsculas). La lista va del código más nuevo al más antiguo.
- **`PATCH /estado` solo permite estas transiciones** (otra → 409 `TRANSICION_INVALIDA`): `recibido → en_cocina` (solo con `pago.estado = confirmado`); recojo: `en_cocina → listo_para_recoger → entregado`; delivery: `en_camino → entregado`. **`en_cocina → en_camino` del delivery no se hace por aquí**: lo hace `POST /admin/entregas/{id}/asignar` (§12) porque necesita repartidor. Cada cambio agrega a `historialEstados` con `usuarioId` y hora.
- Nunca viajan al admin: contraseñas ni datos de pago del cliente más allá de método, monto y captura. **No existe número de operación** (25-nov-2026): nadie lo escribe; se quitó de pedidos y pagos.
- `GET /admin/pedidos/{id}` alimenta el panel lateral de `/pedidos` y la ventana de detalle de `/pedidos-asignados` (§15). Ya no hay pantalla `/pedidos/{id}` en el admin.
- Equivalencia con la web del cliente: los estados son los mismos (`recibido`, `en_cocina`, `en_camino`, `listo_para_recoger`, `entregado`); el backend agrega `pago.estado`, `listoEnCocinaEn` y `repartidorId` al pedido compartido. Para el cliente, un delivery con `listoEnCocinaEn` sigue como «en cocina» hasta que pasa a `en_camino`.
- Códigos de error nuevos: 409 `TRANSICION_INVALIDA`.

## 9 · Pagos (admin) — cerrada (SPEC 11)

Contrato: `src/api/pagos-admin.contrato.ts`. Solo `administrador` (es quien confirma los pagos). Sin efectivo y sin pasarela: todos los pagos se confirman a mano.

| Método | Ruta                                | Entrada                 | Respuesta                       |
| ------ | ----------------------------------- | ----------------------- | ------------------------------- |
| `GET`  | `/admin/pagos/pendientes`           | `?pagina=&tamano=`      | `200 Pagina<PagoPendienteDto>`  |
| `GET`  | `/admin/pagos/{pedidoId}/captura`   | —                       | `200 CapturaPagoDto`            |
| `POST` | `/admin/pagos/{pedidoId}/confirmar` | —                       | `200 PagoResueltoDto`           |
| `POST` | `/admin/pagos/{pedidoId}/rechazar`  | `{ motivo? }` (≤ 200)   | `200 PagoResueltoDto`           |
| `GET`  | `/admin/pagos/confirmados`          | `?dia=&pagina=&tamano=` | `200 Pagina<PagoConfirmadoDto>` |

```ts
PagoPendienteDto = {
  pedidoId,
  codigo,
  hora: fechaIso /* creación del pedido */,
  cliente: string,
  plato: string,
  metodo: "yape" | "plin" | "transferencia",
  montoCentimos,
  tieneCaptura: boolean,
};
CapturaPagoDto = { pedidoId, capturaUrl: string /* ≤ 20 000 */ };
PagoConfirmadoDto = { pedidoId, codigo, cliente, metodo, totalCentimos };
PagoResueltoDto = { pedidoId, codigo, estado: "confirmado" | "rechazado" };
```

Reglas:

- **Pendientes** = pedidos `recibido` con `pago.estado = por_confirmar`, del más antiguo al más nuevo (sin importar el día; un pago viejo sin resolver sigue apareciendo). La pantalla los consulta **cada 15 s**, paginados (`tamano` 12 en la pantalla, máximo 50) para no traer listas largas en cada sondeo.
- **Confirmar** → `pago.estado = confirmado`: la etapa pasa a «Por preparar» y el pedido aparece en cocina. **Rechazar** → `pago.estado = rechazado`: el pedido sigue `recibido` (etapa «Pago rechazado») y **se avisa al cliente** (push o correo; lo envía el backend). El motivo es opcional y, si existe, debe poder mostrarse al cliente.
- Solo se resuelve un pago pendiente: si ya fue resuelto (por otro administrador a la vez) o el pedido ya avanzó → 409 `CONFLICTO` («El pago ya fue resuelto por otra persona»). Pedido inexistente → 404; id inválido o motivo > 200 → 422.
- Ambas acciones guardan **quién y cuándo** (`resueltoPorId`, `resueltoEn`) y el motivo de rechazo; son auditables y no se exponen en estas respuestas.
- `GET /confirmados`: pedidos del `dia` (por defecto hoy en `America/Lima`) con `pago.estado = confirmado`, del código más nuevo al más antiguo.
- **La captura no viaja en las listas** (SPEC 25 · rendimiento): `PagoPendienteDto` solo trae `tieneCaptura` y `PedidoAdminDto.pago` no trae captura. La imagen se pide con `GET /admin/pagos/{pedidoId}/captura` solo al abrir la ventana «Ver captura»; responde 404 si el pedido no existe, no tiene captura o el pago ya no está por confirmar, y 403 a cocinero y repartidor.
- `capturaUrl`: URL **firmada de corta duración**. El frontend la muestra solo como `<img>` y solo acepta `https:`, `blob:` o `data:image/...`; hay que agregar el origen del backend a `img-src` de la CSP (SPEC 20).
- **Cambio en la web del cliente**: necesita un endpoint para **reenviar la captura** de un pago rechazado (propuesta `POST /me/pedidos/{id}/comprobante`, multipart) que devuelva el pago a `por_confirmar`; entonces reaparece en `/admin/pagos/pendientes`.
- El pago se revisa por monto y captura; no hay número de operación (P5 cerrado el 25-nov-2026). Pendiente de la spec: si el motivo debe ser obligatorio.

## 10 · Cocina — cerrada (SPEC 12)

Contrato: `src/api/cocina.contrato.ts`. Roles: `cocinero` y `administrador` (el repartidor recibe 403). **Ninguna respuesta trae datos de pago, montos ni teléfono del cliente.**

| Método | Ruta                                  | Entrada           | Respuesta               |
| ------ | ------------------------------------- | ----------------- | ----------------------- |
| `GET`  | `/admin/cocina/pedidos`               | `?franja=` (opc.) | `200 PedidoCocinaDto[]` |
| `POST` | `/admin/cocina/pedidos/{id}/empezar`  | —                 | `200 PedidoCocinaDto`   |
| `POST` | `/admin/cocina/pedidos/{id}/listo`    | —                 | `200 PedidoCocinaDto`   |
| `GET`  | `/admin/cocina/pedidos/{id}/etiqueta` | —                 | `200 EtiquetaDto`       |

```ts
PedidoCocinaDto = { id, codigo, franja, tipoEntrega: "delivery" | "recojo", cliente: string /* nombre */,
  alergias: string[], nota: string | null,
  plato: { nombre, gramos }, carbohidrato: { nombre, gramos },
  bebida: { nombre, gramos /* ml */ } | null, ensalada: { nombre, gramos } | null, cubiertos: boolean,
  etapa: "por_preparar" | "en_cocina" | "listo_para_entregar" }
EtiquetaDto = PedidoCocinaDto & { direccion: string | null, referencia: string | null }
```

Reglas:

- **Lista**: pedidos del día de `America/Lima` con `pago.estado = confirmado` cuya etapa es `por_preparar`, `en_cocina` o `listo_para_entregar`, del más antiguo al más nuevo (primero en entrar, primero en servirse). Los `en_camino`, `entregado` y los de pago sin confirmar o rechazado **no aparecen**. La pantalla consulta cada **15 s** y filtra por franja en el cliente (la franja de las opciones sale de la propia lista, porque el cocinero no puede leer la configuración); `?franja=` es el texto exacto de `franja`.
- Los **gramos** (`plato`, `carbohidrato`, `ensalada`, `bebida`) llegan ya calculados por el servidor (§5): la cocina sirve lo que indica la tarjeta.
- **Empezar**: `recibido` + pago confirmado → `en_cocina`. **Marcar listo**: solo si está `en_cocina` y aún no está listo; **recojo** → `listo_para_recoger`; **delivery** → sigue `en_cocina` y guarda `listoEnCocinaEn`. Cualquier otro caso → 409 `TRANSICION_INVALIDA`. Pedido que no está en cocina (sin pago confirmado, en camino, entregado o de otro día) → 404; id inválido → 422.
- Auditoría: guardar `usuarioId` y hora de cada acción (el cambio de estado va a `historialEstados`; el «listo» del delivery debe registrarse aparte porque no cambia el estado).
- La **etiqueta** (80 × 100 mm) se imprime desde el navegador (`window.print()`); el backend solo entrega los datos. Incluye dirección y referencia para el delivery.
- Pendiente de la spec: si el cocinero puede retroceder un estado por error (hoy no).

## 11 · Producción — cerrada (SPEC 13)

Contrato: `src/api/produccion.contrato.ts`. Roles: `cocinero` y `administrador` (el repartidor recibe 403).

| Método | Ruta                | Entrada                       | Respuesta                 |
| ------ | ------------------- | ----------------------------- | ------------------------- |
| `GET`  | `/admin/produccion` | `?dia=&tipo=&pagina=&tamano=` | `200 ProduccionDelDiaDto` |

```ts
ProduccionDelDiaDto = {
  dia,
  porcionesAPreparar,
  porcionesPreparadas,
  componentes: Pagina<{
    tipo: "plato" | "carbohidrato" | "ensalada" | "bebida";
    nombre;
    porciones;
    gramosTotales;
    gramosPendientes;
  }>,
};
```

Reglas (las calcula el servidor):

- Se consideran los pedidos del `dia` (por defecto hoy en `America/Lima`) con `pago.estado = confirmado`. `porcionesAPreparar` = cantidad de esos pedidos; `porcionesPreparadas` = los que ya están `listo_para_entregar`, `en_camino` o `entregado`.
- `componentes` agrupa por `(tipo, nombre)` sumando los gramos de plato, carbohidrato, ensalada y bebida (ml) de cada pedido; `porciones` = cuántos pedidos incluyen ese componente; `gramosPendientes` = los gramos de los pedidos que todavía no están preparados. Orden: tipo (plato, carbohidrato, ensalada, bebida) y luego nombre. `tamano` máximo 50 (la pantalla usa 10).
- `?tipo=` (`plato` · `carbohidrato` · `bebida` · `ensalada`; en pantalla «Menú», «Carbohidratos», «Bebidas», «Ensaladas») filtra **solo `componentes`** a ese tipo; los indicadores siempre son del día completo. Sin `tipo` trae todos. Tipo inválido → 422. Se quitaron `?plato=` y `platosDelDia` (25-nov-2026).
- Las bebidas se muestran en **ml** (`gramosTotales` de una bebida son mililitros).
- Requiere que cada pedido guarde `ensalada` y `bebida` con `{ nombre, gramos }` (ver §8).

## 12 · Entregas — cerrada (SPEC 14 y 15)

Contrato: `src/api/entregas.contrato.ts`.

### Administrador (SPEC 14) — solo `administrador`

| Método | Ruta                                   | Entrada            | Respuesta                |
| ------ | -------------------------------------- | ------------------ | ------------------------ |
| `GET`  | `/admin/entregas/listos`               | —                  | `200 PedidoListoDto[]`   |
| `GET`  | `/admin/repartidores`                  | `?activos=true`    | `200 RepartidorDto[]`    |
| `POST` | `/admin/entregas/{id}/entrega-directa` | —                  | `200 EntregaResueltaDto` |
| `POST` | `/admin/entregas/{id}/asignar`         | `{ repartidorId }` | `200 EntregaResueltaDto` |

```ts
PedidoListoDto = {
  id,
  codigo,
  franja,
  tipoEntrega,
  cliente: string,
  plato: string,
  direccion: string | null,
  referencia: string | null,
  nota: string | null,
};
RepartidorDto = { id, nombre };
EntregaResueltaDto = { id, codigo, estado: "en_camino" | "entregado" };
```

- **Listos** = pedidos del día con pago confirmado y etapa `listo_para_entregar` (delivery `en_cocina` con `listoEnCocinaEn`, o recojo `listo_para_recoger`), del más antiguo al más nuevo. La pantalla consulta cada **15 s**.
- **Entrega directa** (el cliente recoge en el local): `→ entregado`. **Asignar**: `→ en_camino`, guarda `repartidor` del pedido. Ambas guardan `usuarioId` y hora en `historialEstados`.
- El pedido ya no está listo (otra persona lo resolvió) → 409 `CONFLICTO`. Repartidor inexistente, con otro rol o inactivo → 422 `REGLA_NEGOCIO`; pedido sin dirección (recojo) no puede ir por delivery → 422 `REGLA_NEGOCIO`; id inexistente → 404.
- `GET /admin/repartidores` ordena por nombre; sin `activos=true` devuelve también los desactivados. (SPEC 17 reutiliza esta ruta.) Decisión de la spec: la pantalla permite elegir Delivery también para un pedido de recojo si tiene dirección; si no la tiene avisa y obliga a usar Entrega directa.

### Repartidor (SPEC 15) — solo `repartidor`

| Método | Ruta                                 | Entrada                 | Respuesta                |
| ------ | ------------------------------------ | ----------------------- | ------------------------ |
| `GET`  | `/admin/mis-entregas`                | `?dia=&pagina=&tamano=` | `200 MisEntregasDto`     |
| `POST` | `/admin/mis-entregas/{id}/entregado` | —                       | `200 EntregaResueltaDto` |

```ts
MisEntregasDto = {
  dia,
  porEntregar,
  entregadosHoy,
  entregas: PaginaDto<{
    id;
    codigo;
    estado: "en_camino";
    cliente: { nombre; telefono };
    plato: string;
    direccion: string | null;
    referencia: string | null;
  }>,
};
```

- Solo pedidos **asignados al repartidor de la sesión**. `entregas` lista únicamente los `en_camino`; `entregadosHoy` cuenta los `entregado` del día. Consulta cada **15 s**.
- **Paginada (SPEC 25 · Rendimiento)**: `pagina` desde 1 y `tamano` 1–50 (por defecto 10). `porEntregar` y `entregadosHoy` son del día completo, no de la página. El admin pide de 10 en 10.
- `marcarEntregado`: pedido de otro repartidor, sin repartidor o inexistente → **404** (no revela pedidos ajenos); si no está `en_camino` → 409 `TRANSICION_INVALIDA`. Guarda `usuarioId` y hora.
- **El teléfono del cliente solo se muestra al repartidor asignado y mientras el pedido está en camino**; el frontend arma el enlace `tel:` solo si el número cumple `^\+?\d{6,15}$`.
- No se implementa el «Cobrar» en efectivo del diseño (contradice «sin efectivo»).

## 13 · Dashboard y contadores — cerrada (SPEC 16)

Contrato: `src/api/dashboard.contrato.ts`.

| Método | Ruta                | Entrada | Respuesta                                     | Roles                                      |
| ------ | ------------------- | ------- | --------------------------------------------- | ------------------------------------------ |
| `GET`  | `/admin/dashboard`  | `?dia=` | `200 ResumenDiaDto`                           | `administrador`                            |
| `GET`  | `/admin/contadores` | —       | `200 ContadoresDto` (solo las claves del rol) | los tres roles (el repartidor recibe `{}`) |

```ts
ResumenDiaDto = { dia, pedidos, entregados, ventasCentimos,
  pagosPorConfirmar,
  porEstado: { estado: EtapaPedido, cantidad }[]   /* las 7 etapas, en orden, siempre */,
  porFranja: { franja: string, cantidad }[]        /* "Inmediata" + franjas activas + cualquier otra con pedidos */,
  platosMasPedidos: { plato, cantidad }[]          /* máximo 4, de mayor a menor */,
  contadores: ContadoresDto                         /* los mismos del menú, para no pedirlos aparte (SPEC 25) */ }
ContadoresDto = { pagosPorConfirmar?: number, porPreparar?: number, listos?: number }
```

Reglas (las calcula el servidor):

- `dia` por defecto = hoy en `America/Lima`. `pedidos` = pedidos del día; `entregados` = estado `entregado`; **ventas = suma de `totalCentimos` de los pedidos con `pago.estado = confirmado`** (no incluye pagos por confirmar ni rechazados); `pagosPorConfirmar` = etapa `pago_por_confirmar`.
- `porEstado` va por **etapa** (§8) y siempre trae las 7; el frontend oculta «Pago rechazado» cuando es 0. Cada bloque enlaza a `/pedidos?estado=<etapa>`.
- `porFranja`: «Inmediata» primero, luego las franjas **activas** de la configuración (§4) con cantidad 0 si nadie pidió, y cualquier otra franja con pedidos, ordenadas por hora (las horas de 1 a 7 cuentan como p. m.). `platosMasPedidos` desempata por nombre.
- **Contadores del menú** (el frontend los consulta cada **15 s**): `administrador` → `pagosPorConfirmar` (todos los pagos pendientes, de cualquier día), `porPreparar` (etapa `por_preparar`, hoy) y `listos` (etapa `listo_para_entregar`, hoy); `cocinero` → solo `porPreparar`; `repartidor` → `{}`. Se usó la clave `listos` (la de la navegación) en lugar de `listosParaEntregar` que decía la spec.
- Confirmar un pago o mover un pedido actualiza estos valores en ≤ 15 s (sondeo). Además, el frontend vuelve a pedir `/admin/contadores` en cuanto termina cualquier mutación de pedidos (SPEC 25).
- **`ResumenDiaDto.contadores`** (SPEC 25 · Rendimiento): el resumen trae los contadores del menú del administrador. En `/dashboard` el frontend no consulta `/admin/contadores` por separado: un solo pedido cada 15 s alimenta la pantalla y las insignias.
- No se calcula el «promedio de kcal» del diseño.

## 14 · Cuenta propia — cerrada en mock (SPEC 21)

Contrato: `src/api/cuenta.contrato.ts`. Pantalla `/mi-perfil` (los tres roles). Los datos que muestra (nombre, correo, rol, iniciales) se leen de `GET /admin/sesion` (§3); **no hace falta un `GET` nuevo**.

| Método | Ruta                   | Entrada                                 | Respuesta | Roles          |
| ------ | ---------------------- | --------------------------------------- | --------- | -------------- |
| `PUT`  | `/admin/me/contrasena` | `{ contrasenaActual, contrasenaNueva }` | `204`     | los tres roles |

```ts
CambiarContrasenaDto = {
  contrasenaActual: string /* 1–128 */,
  contrasenaNueva: string /* 12–128, distinta de contrasenaActual */,
};
```

Errores:

| Caso                                   | Respuesta                                                                               |
| -------------------------------------- | --------------------------------------------------------------------------------------- |
| Sin sesión o sesión vencida            | 401 `NO_AUTENTICADO`                                                                    |
| Entrada inválida                       | 422 `VALIDACION` con `campos.contrasenaActual` / `campos.contrasenaNueva`               |
| La contraseña actual no es correcta    | 422 `VALIDACION` con `campos.contrasenaActual = "La contraseña actual no es correcta."` |
| Demasiados fallos de contraseña actual | 429 `DEMASIADOS_INTENTOS` con `campos.reintentarEn` (recomendado, mismas reglas que §3) |

Reglas:

- Cada usuario cambia **solo su propia** contraseña: el `id` sale de la sesión, nunca del cuerpo ni de la URL.
- La contraseña actual incorrecta responde **422, no 401**: un 401 `NO_AUTENTICADO` haría que el frontend cierre la sesión.
- Se guarda el nuevo `hashContrasena` (Argon2id) y se actualiza `actualizadoEn`. Se recomienda **cerrar las demás sesiones** del usuario y mantener la actual.
- Se registra en la auditoría (`usuarioId`, fecha), nunca la contraseña.
- Los fallos de contraseña actual cuentan para el bloqueo por intentos (§3) para evitar adivinarla con una sesión robada.
- En el mock, la contraseña nueva solo vive en memoria (`reglas/credenciales.ts`), igual que las de usuarios nuevos (§2).

## 15 · Pedidos asignados — cerrada en mock (SPEC 22)

Contrato: `src/api/entregas.contrato.ts`. Pantalla `/pedidos-asignados` (solo `administrador`), grupo «Entregas» del menú.

| Método | Ruta                        | Entrada                               | Respuesta                 | Roles           |
| ------ | --------------------------- | ------------------------------------- | ------------------------- | --------------- |
| `GET`  | `/admin/entregas/asignados` | `?dia=&repartidorId=&pagina=&tamano=` | `200 PedidosAsignadosDto` | `administrador` |

```ts
PedidoAsignadoDto = {
  id, codigo, franja,
  cliente: string, plato: string, direccion: string | null,
  repartidor: { id, nombre },
  estado: "en_camino" | "entregado",
  asignadoEn: string /* ISO, último cambio a en_camino */,
  entregadoEn: string | null /* ISO, último cambio a entregado */,
};
ResumenRepartidorDto = { id, nombre, enCamino: number, entregados: number };
PedidosAsignadosDto = {
  dia, enCamino, entregados,
  repartidores: ResumenRepartidorDto[],
  pedidos: PaginaDto<PedidoAsignadoDto>,
};
```

Reglas:

- `dia` por defecto es hoy en `America/Lima`. Solo pedidos del día con `repartidor` y estado `en_camino` o `entregado`, del más reciente al más antiguo por `asignadoEn`.
- `repartidorId` filtra `pedidos`, `enCamino` y `entregados`; `repartidores` siempre resume a todos (repartidores activos y los inactivos que tengan pedidos ese día), ordenados por nombre. La pantalla lo usa para los chips con su cantidad.
- **Paginada (SPEC 25 · Rendimiento)**: `pagina` desde 1 y `tamano` 1–50 (por defecto 10). Solo `pedidos` se pagina; `enCamino`, `entregados` y `repartidores` se calculan sobre todo el día (con el filtro de repartidor cuando aplica). El admin pide de 10 en 10 y vuelve a la página 1 al cambiar de repartidor.
- `asignadoEn` / `entregadoEn` salen de `historialEstados`. La pantalla consulta cada **15 s**.
- Errores: sin sesión 401; cocinero o repartidor 403 `SIN_PERMISO`; `dia` o `repartidorId` inválidos 422 `VALIDACION`. Un `repartidorId` válido sin pedidos devuelve `pedidos: []`.
- Al pulsar el código del pedido se abre una **ventana** con el detalle (alergias, notas, plato y carbohidrato en g, bebida en ml, ensalada en g, cubiertos, entrega, repartidor, pago y total) que se carga con `GET /admin/pedidos/{id}` (§8). No se navega a otra pantalla.

## 16 · Rendimiento — requisitos para el backend (SPEC 25)

El frontend ya pagina las listas largas, no pide capturas en las listas, hace actualizaciones optimistas y corta cada petición a los 10 s (`shared/infraestructura/http/cliente-http.ts`). El backend debe acompañar con:

- **Paginación** `?pagina=&tamano=` (1–50, por defecto 10) y respuesta `PaginaDto<T>` en pagos pendientes (§9), mis entregas (§12) y pedidos asignados (§15), además de las que ya existían.
- **Capturas fuera de las listas**: solo `GET /admin/pagos/{pedidoId}/captura` devuelve la URL firmada (§9).
- **Seleccionar solo las columnas** que pide cada DTO (las listas no deben leer capturas, historial ni direcciones si el DTO no las trae).
- **Consultas sin N+1**: joins o carga por lotes para pedido + cliente + plato + repartidor.
- **Índices** para las consultas más comunes: pedidos por `(usuario, fecha)`, pedidos por `(estado, fecha)` y por `(repartidor_id, fecha)`, notificaciones por `(usuario, leida)`.
- **Cola de trabajos** para tareas lentas: notificaciones al cliente, generación de etiquetas y validación de comprobantes. Las respuestas HTTP no esperan a esas tareas.
- **Caché (Redis)** de menú del día, configuración y datos del proveedor, con invalidación al escribir (`PUT /admin/configuracion/*`, cambios del menú del día).
- **Pool de conexiones** a la base de datos y servidor en la **misma región** que la base.
- **Varias instancias sin estado** detrás de un balanceador: la sesión viaja en la cookie, nada en memoria del proceso.
- **CDN** para `/_next/static` (ya sale `immutable`) y `/images` (`Cache-Control: public, max-age=86400, stale-while-revalidate=604800`). El admin acepta `URL_CDN` (variable de servidor) como `assetPrefix`.
- **Brotli** en el proxy o la CDN (Next deja `compress` en gzip por defecto).
- **Timeouts** hacia APIs externas (Google, geocodificación) y en cada consulta a la base.
- **OpenTelemetry** con trazas de las peticiones lentas (p95 > 500 ms).
- **Métricas de usuarios reales**: endpoint que reciba `POST` con `{ nombre, valor, id, calificacion, ruta }` (Web Vitals, `navigator.sendBeacon`, `Content-Type: application/json`). El frontend lo usa si existe `NEXT_PUBLIC_URL_METRICAS`.
