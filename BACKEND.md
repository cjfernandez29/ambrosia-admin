# BACKEND.md — lo que el backend de Ambrosía debe ofrecer a la web de administración

> **Documento vivo.** Se actualiza al cerrar cada spec (`specs/00-guia-specs.md` §5). Con él se construirá el backend.
> Backend: **el mismo backend de Ambrosía** que ya usa la web del cliente (`../ambrosia-frontend/src/api/README.md`). El admin agrega las rutas `/admin/...` y lee los datos que crea la app del cliente.
> Estado: **SPEC 01 a 19 cerradas (21-nov-2026)**; las SPEC 02, 05, 18 y 19 no agregan APIs. Todas las secciones están cerradas y coinciden con `src/api/`.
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
| `cocinero`      | `/admin/sesion`, `/admin/cocina/...`, `/admin/produccion`, `/admin/contadores` (solo `porPreparar`)                          |
| `repartidor`    | `/admin/sesion`, `/admin/mis-entregas/...`                                                                                   |

Rutas de la web por rol (las aplica el frontend con `PERMISOS_POR_ROL`; el backend repite la autorización en cada endpoint):

| Rol             | Pantalla inicial | Rutas de la web                                                                                                                                                                 |
| --------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `administrador` | `/dashboard`     | `/dashboard`, `/pedidos/*`, `/pagos`, `/menu-del-dia`, `/platos`, `/clientes/*`, `/suscripciones`, `/cocina`, `/asignar-entregas`, `/produccion`, `/usuarios`, `/configuracion` |
| `cocinero`      | `/cocina`        | `/cocina`, `/produccion`                                                                                                                                                        |
| `repartidor`    | `/mis-entregas`  | `/mis-entregas`                                                                                                                                                                 |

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

## 4 · Configuración — cerrada (SPEC 06)

Contrato: `src/api/configuracion.contrato.ts`. Solo `administrador` (403 `SIN_PERMISO` para los demás). Alimenta `GET /config/entrega` y `GET /pagos/datos` de la web del cliente.

| Método | Ruta                                | Entrada                            | Respuesta              |
| ------ | ----------------------------------- | ---------------------------------- | ---------------------- |
| `GET`  | `/admin/configuracion`              | —                                  | `200 ConfiguracionDto` |
| `PUT`  | `/admin/configuracion/pedidos`      | `HorarioPedidosDto`                | `200 ConfiguracionDto` |
| `PUT`  | `/admin/configuracion/franjas`      | `{ franjas: FranjaDto[] }`         | `200 ConfiguracionDto` |
| `PUT`  | `/admin/configuracion/zonas`        | `{ zonas: ZonaDto[] }`             | `200 ConfiguracionDto` |
| `PUT`  | `/admin/configuracion/metodos-pago` | `{ metodosPago: MetodoPagoDto[] }` | `200 ConfiguracionDto` |

```ts
ConfiguracionDto = {
  pedidos: { horaInicio: "HH:mm", horaFin: "HH:mm", entregaInmediataMin: "25-35" | "35-45" | "45-60" },
  franjas: { id, inicio: "HH:mm", fin: "HH:mm", activa }[],
  zonas: { id, nombre /* 2–60 */, costoCentimos /* 0–5000 */, activa }[],
  puntosRecojo: { id, nombre, direccion, estado: "activo" | "proximamente" }[],
  metodosPago: { id: "yape" | "plin" | "transferencia", nombre, nota /* ≤ 160 */, activo }[],
}
```

Reglas (422 `VALIDACION` con `campos` por ruta, p. ej. `horaFin`, `0.costoCentimos`, `franjas`):

- `horaFin` posterior a `horaInicio`; cada franja termina después de empezar.
- Al menos **una franja activa** y **un método de pago activo**; ids sin repetir; máximo 12 franjas y 20 zonas.
- Costo de cada zona entero entre 0 y 5000 céntimos.
- Cada `PUT` reemplaza **solo** su bloque y devuelve la configuración completa. Los puntos de recojo son de solo lectura en esta entrega.
- Auditoría: guardar `usuarioId` y fecha de cada cambio.
- La web del cliente debe leer de aquí el horario (hoy fijo en 11:00), las franjas activas y el costo de cada zona.

Pendientes del cerebro: P3 (horario 11:00, "Inmediata" y franja 2:00–2:30), P4 (zonas y montos reales) y la dirección real del local. La semilla del mock usa montos de ejemplo.

## 5 · Platos y calorías — cerrada (SPEC 07)

Contrato: `src/api/platos.contrato.ts`. Solo `administrador` (los demás reciben 403 `SIN_PERMISO`). Es la fuente de `GET /menu/del-dia` y del cálculo de porción de la web del cliente (`POST /menu/platos/{id}/porcion`).

| Método | Ruta                   | Entrada                                      | Respuesta                        |
| ------ | ---------------------- | -------------------------------------------- | -------------------------------- |
| `GET`  | `/admin/platos`        | `?pagina=&tamano=&categoria=&q=`             | `200 Pagina<PlatoCatalogoDto>`   |
| `GET`  | `/admin/platos/{id}`   | —                                            | `200 PlatoCatalogoDto` o 404     |
| `POST` | `/admin/platos`        | `GuardarPlatoDto`                            | `201 PlatoCatalogoDto`           |
| `PUT`  | `/admin/platos/{id}`   | `GuardarPlatoDto` (reemplaza todo el plato)  | `200 PlatoCatalogoDto`           |
| `POST` | `/admin/platos/previa` | `{ kcalCliente, kcalBebida, componentes[] }` | `200 PreviaPlatoDto` (no guarda) |

```ts
ComponenteEntradaDto = { nombre /* 2–60 */, gramos /* 1–2000 */, kcalPor100g /* 0–900 */,
  proteinaPor100g, carbohidratosPor100g, grasaPor100g /* 0–100, admiten decimales */ }
GuardarPlatoDto = { nombre /* 2–80 */, categoria: "plato" | "carbohidrato" | "ensalada" | "bebida" | "postre",
  precioCentimos /* 1–100000 */, ingredientes: string[] /* ≤ 30 */, alergenos: string[] /* ≤ 12 */,
  componentes: ComponenteEntradaDto[] /* 1–20 */, intercambios: { de, a }[] /* ≤ 20 */ }
PlatoCatalogoDto = { id, codigo /* PLA001… correlativo */, nombre, categoria, servicio: "almuerzo",
  cantidadBase, unidad: "g" | "ml", precioCentimos, ingredientes, alergenos,
  componentes: (ComponenteEntradaDto & { kcal, proteinaG, carbohidratosG, grasaG })[],
  intercambios, totales: { kcal, proteinaG, carbohidratosG, grasaG } }
PreviaPlatoDto = { componentes /* con kcal y macros calculados */, totales,
  porcion: { kcalCliente, kcalBebida, componentes: { nombre, gramos }[] } }
```

Reglas:

- **Todo lo nutricional lo calcula el servidor**: por componente `kcal = round(gramos × kcalPor100g / 100)` (igual para proteína, carbohidratos y grasa); `totales` = suma de componentes; `cantidadBase` = suma de gramos; `unidad` = `ml` solo en bebidas.
- Porción para el cliente: se escalan **todos** los gramos con `factor = (kcalCliente − kcalBebida) / totales.kcal` (redondeo al entero, mínimo 0; si el plato no tiene kcal el factor es 1). Es la misma regla que usará `POST /menu/platos/{id}/porcion` de la web del cliente. `kcalCliente` 200–2500, `kcalBebida` 0–1000.
- `codigo` correlativo `PLA` + 3 dígitos, nunca se reutiliza ni cambia al editar.
- Nombre único por categoría, sin distinguir mayúsculas ni tildes (409 `CONFLICTO`, `campos.nombre`).
- 422 `VALIDACION`: componentes repetidos, intercambio cuyo `de` no es un componente del plato, valores fuera de rango.
- `GET` ordena por `codigo`; `q` busca en nombre y código sin tildes ni mayúsculas; `tamano` máximo 50.
- Se agregó **`POST /admin/platos/previa`** (la spec decía `/{id}/previa-porcion`) para poder mostrar la vista previa de un plato que todavía no se guarda mientras se editan los gramos.
- Auditoría: `usuarioId` y fecha de cada alta o edición. Sin fotos de platos (fuera de alcance).

Decisiones de la spec: el cliente de referencia de la vista previa se elige en la ventana (por defecto 600 kcal, bebida 0); los alérgenos se eligen de una lista cerrada en la pantalla (Gluten, Lácteos, Huevo, Pescado, Mariscos, Frutos secos, Maní, Soya, Sésamo) pero el backend guarda texto corto.

## 6 · Menú del día — cerrada (SPEC 08)

Contrato: `src/api/menu-del-dia.contrato.ts`. Solo `administrador`. Alimenta `GET /menu/del-dia` de la web del cliente (solo los platos con `activo = true`; los agotados se muestran como no disponibles).

| Método   | Ruta                                                  | Entrada              | Respuesta                |
| -------- | ----------------------------------------------------- | -------------------- | ------------------------ |
| `GET`    | `/admin/menu-del-dia?dia=`                            | `dia` opcional (hoy) | `200 MenuDelDiaAdminDto` |
| `POST`   | `/admin/menu-del-dia/{seccion}/platos`                | `{ platoId, dia? }`  | `200 MenuDelDiaAdminDto` |
| `DELETE` | `/admin/menu-del-dia/{seccion}/platos/{platoId}?dia=` | —                    | `200 MenuDelDiaAdminDto` |
| `PATCH`  | `/admin/menu-del-dia/{seccion}/platos/{platoId}`      | `{ activo, dia? }`   | `200 MenuDelDiaAdminDto` |

```ts
MenuDelDiaAdminDto = { dia: "YYYY-MM-DD", secciones: {
  id: "almuerzos" | "carbohidratos" | "ensaladas" | "bebidas",
  nombre, nota, categoria /* categoría de plato que admite la sección */,
  platos: { platoId, nombre, kcal, precioCentimos, activo }[] }[] }
```

Reglas:

- Las cuatro secciones siempre vienen, en este orden, aunque estén vacías. Un día sin menú devuelve las cuatro vacías.
- Categoría admitida: `almuerzos → plato`, `carbohidratos → carbohidrato`, `ensaladas → ensalada`, `bebidas → bebida`. Otra categoría → 422 `REGLA_NEGOCIO`; plato ya en la sección → 409 `CONFLICTO`; plato o sección fuera de menú → 404; máximo 30 platos por sección.
- Agregar deja el plato `activo = true`. Quitar no borra el plato del catálogo.
- `nombre`, `kcal` y `precioCentimos` salen del catálogo (§5): si el plato se edita, el menú lo refleja.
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
  pago: { metodo: "yape" | "plin" | "transferencia", montoCentimos, numeroOperacion: string | null,
          capturaUrl: string | null, estado: "por_confirmar" | "confirmado" | "rechazado" },
  estado: "recibido" | "en_cocina" | "en_camino" | "listo_para_recoger" | "entregado",
  listoEnCocinaEn: fechaIso | null, totalCentimos,
  historialEstados: { estado, en: fechaIso, usuarioId: string | null }[] }
ContadoresPorEtapaDto = { dia, total, porEtapa: { etapa, cantidad }[] /* las 7 etapas, siempre */ }
```

Reglas:

- **Los gramos llegan calculados por el servidor** (porción según las kcal del almuerzo del cliente, §5). El admin nunca los recalcula. `bebida.gramos` son mililitros. Se agregó `{ nombre, gramos }` a ensalada y bebida (la spec decía solo el nombre) para sumar la producción del día (§11).
- **Etapa** (no se guarda; ver `CEREBRO.md` §12.1): `recibido` + pago `por_confirmar` → `pago_por_confirmar`; + `rechazado` → `pago_rechazado`; + `confirmado` → `por_preparar`; `en_cocina` sin `listoEnCocinaEn` → `en_cocina`; `en_cocina` con `listoEnCocinaEn` o `listo_para_recoger` → `listo_para_entregar`; `en_camino`; `entregado`.
- `?estado=` en la lista y en las URLs de la web (`/pedidos?estado=en_cocina`) es **una etapa**, no un estado de la web del cliente. Valores: `pago_por_confirmar`, `pago_rechazado`, `por_preparar`, `en_cocina`, `listo_para_entregar`, `en_camino`, `entregado`. `dia` por defecto = hoy en `America/Lima`. `q` busca en código y nombre del cliente (sin tildes ni mayúsculas). La lista va del código más nuevo al más antiguo.
- **`PATCH /estado` solo permite estas transiciones** (otra → 409 `TRANSICION_INVALIDA`): `recibido → en_cocina` (solo con `pago.estado = confirmado`); recojo: `en_cocina → listo_para_recoger → entregado`; delivery: `en_camino → entregado`. **`en_cocina → en_camino` del delivery no se hace por aquí**: lo hace `POST /admin/entregas/{id}/asignar` (§12) porque necesita repartidor. Cada cambio agrega a `historialEstados` con `usuarioId` y hora.
- Nunca viajan al admin: contraseñas ni datos de pago del cliente más allá de método, monto, n.º de operación y captura.
- Equivalencia con la web del cliente: los estados son los mismos (`recibido`, `en_cocina`, `en_camino`, `listo_para_recoger`, `entregado`); el backend agrega `pago.estado`, `listoEnCocinaEn` y `repartidorId` al pedido compartido. Para el cliente, un delivery con `listoEnCocinaEn` sigue como «en cocina» hasta que pasa a `en_camino`.
- Códigos de error nuevos: 409 `TRANSICION_INVALIDA`.

## 9 · Pagos (admin) — cerrada (SPEC 11)

Contrato: `src/api/pagos-admin.contrato.ts`. Solo `administrador` (es quien confirma los pagos). Sin efectivo y sin pasarela: todos los pagos se confirman a mano.

| Método | Ruta                                | Entrada                 | Respuesta                       |
| ------ | ----------------------------------- | ----------------------- | ------------------------------- |
| `GET`  | `/admin/pagos/pendientes`           | —                       | `200 PagoPendienteDto[]`        |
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
  numeroOperacion: string | null,
  capturaUrl: string | null,
};
PagoConfirmadoDto = { pedidoId, codigo, cliente, metodo, totalCentimos };
PagoResueltoDto = { pedidoId, codigo, estado: "confirmado" | "rechazado" };
```

Reglas:

- **Pendientes** = pedidos `recibido` con `pago.estado = por_confirmar`, del más antiguo al más nuevo (sin importar el día; un pago viejo sin resolver sigue apareciendo). La pantalla los consulta **cada 15 s**.
- **Confirmar** → `pago.estado = confirmado`: la etapa pasa a «Por preparar» y el pedido aparece en cocina. **Rechazar** → `pago.estado = rechazado`: el pedido sigue `recibido` (etapa «Pago rechazado») y **se avisa al cliente** (push o correo; lo envía el backend). El motivo es opcional y, si existe, debe poder mostrarse al cliente.
- Solo se resuelve un pago pendiente: si ya fue resuelto (por otro administrador a la vez) o el pedido ya avanzó → 409 `CONFLICTO` («El pago ya fue resuelto por otra persona»). Pedido inexistente → 404; id inválido o motivo > 200 → 422.
- Ambas acciones guardan **quién y cuándo** (`resueltoPorId`, `resueltoEn`) y el motivo de rechazo; son auditables y no se exponen en estas respuestas.
- `GET /confirmados`: pedidos del `dia` (por defecto hoy en `America/Lima`) con `pago.estado = confirmado`, del código más nuevo al más antiguo.
- `capturaUrl`: URL **firmada de corta duración** (o `null`). El frontend la muestra solo como `<img>` y solo acepta `https:`, `blob:` o `data:image/...`; hay que agregar el origen del backend a `img-src` de la CSP (SPEC 20).
- **Cambio en la web del cliente**: necesita un endpoint para **reenviar la captura** de un pago rechazado (propuesta `POST /me/pedidos/{id}/comprobante`, multipart) que devuelva el pago a `por_confirmar`; entonces reaparece en `/admin/pagos/pendientes`.
- Pendiente P5 del cerebro: la web del cliente hoy no pide el número de operación (`numeroOperacion` puede venir `null`). Pendiente de la spec: si el motivo debe ser obligatorio.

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

| Método | Ruta                | Entrada                        | Respuesta                 |
| ------ | ------------------- | ------------------------------ | ------------------------- |
| `GET`  | `/admin/produccion` | `?dia=&plato=&pagina=&tamano=` | `200 ProduccionDelDiaDto` |

```ts
ProduccionDelDiaDto = { dia, porcionesAPreparar, porcionesPreparadas,
  platosDelDia: string[] /* nombres de plato con pago confirmado ese día, para el filtro */,
  componentes: Pagina<{ tipo: "plato" | "carbohidrato" | "ensalada" | "bebida",
    nombre, porciones, gramosTotales, gramosPendientes }> }
```

Reglas (las calcula el servidor):

- Se consideran los pedidos del `dia` (por defecto hoy en `America/Lima`) con `pago.estado = confirmado`. `porcionesAPreparar` = cantidad de esos pedidos; `porcionesPreparadas` = los que ya están `listo_para_entregar`, `en_camino` o `entregado`.
- `componentes` agrupa por `(tipo, nombre)` sumando los gramos de plato, carbohidrato, ensalada y bebida (ml) de cada pedido; `porciones` = cuántos pedidos incluyen ese componente; `gramosPendientes` = los gramos de los pedidos que todavía no están preparados. Orden: tipo (plato, carbohidrato, ensalada, bebida) y luego nombre. `tamano` máximo 50 (la pantalla usa 10).
- `?plato=` (nombre exacto del plato) limita **todo** (indicadores y componentes) a los pedidos de ese plato; `platosDelDia` siempre trae todos los platos del día para poder cambiar de filtro. Un plato sin pedidos devuelve cero componentes.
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

| Método | Ruta                                 | Entrada | Respuesta                |
| ------ | ------------------------------------ | ------- | ------------------------ |
| `GET`  | `/admin/mis-entregas`                | `?dia=` | `200 MisEntregasDto`     |
| `POST` | `/admin/mis-entregas/{id}/entregado` | —       | `200 EntregaResueltaDto` |

```ts
MisEntregasDto = { dia, porEntregar, entregadosHoy,
  entregas: { id, codigo, estado: "en_camino", cliente: { nombre, telefono },
              plato: string, direccion: string | null, referencia: string | null }[] }
```

- Solo pedidos **asignados al repartidor de la sesión**. `entregas` lista únicamente los `en_camino`; `entregadosHoy` cuenta los `entregado` del día. Consulta cada **15 s**.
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
  platosMasPedidos: { plato, cantidad }[]          /* máximo 5, de mayor a menor */ }
ContadoresDto = { pagosPorConfirmar?: number, porPreparar?: number, listos?: number }
```

Reglas (las calcula el servidor):

- `dia` por defecto = hoy en `America/Lima`. `pedidos` = pedidos del día; `entregados` = estado `entregado`; **ventas = suma de `totalCentimos` de los pedidos con `pago.estado = confirmado`** (no incluye pagos por confirmar ni rechazados); `pagosPorConfirmar` = etapa `pago_por_confirmar`.
- `porEstado` va por **etapa** (§8) y siempre trae las 7; el frontend oculta «Pago rechazado» cuando es 0. Cada bloque enlaza a `/pedidos?estado=<etapa>`.
- `porFranja`: «Inmediata» primero, luego las franjas **activas** de la configuración (§4) con cantidad 0 si nadie pidió, y cualquier otra franja con pedidos, ordenadas por hora (las horas de 1 a 7 cuentan como p. m.). `platosMasPedidos` desempata por nombre.
- **Contadores del menú** (el frontend los consulta cada **15 s**): `administrador` → `pagosPorConfirmar` (todos los pagos pendientes, de cualquier día), `porPreparar` (etapa `por_preparar`, hoy) y `listos` (etapa `listo_para_entregar`, hoy); `cocinero` → solo `porPreparar`; `repartidor` → `{}`. Se usó la clave `listos` (la de la navegación) en lugar de `listosParaEntregar` que decía la spec.
- Confirmar un pago o mover un pedido actualiza estos valores en ≤ 15 s (sondeo).
- No se calcula el «promedio de kcal» del diseño.
