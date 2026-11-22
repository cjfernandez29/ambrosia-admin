# SPEC 17 · Usuarios y roles

> Estado: **implementada** (21-nov-2026) · Depende de: 04 · Guía: `specs/00-guia-specs.md` · Diseño: "Usuarios y roles"

## 1 · Objetivo

El administrador da de alta y edita a los miembros del equipo con **un solo rol** cada uno, y puede desactivarlos.

## 2 · Alcance

**Entra:** recurso `usuarios`, módulo `usuarios`, `/usuarios`. Reemplaza la lectura directa de `USUARIOS_EQUIPO_DEMO` por el recurso del mock.
**No entra:** recuperar contraseña; borrado definitivo (se desactiva).

## 3 · Roles

Solo `administrador`.

## 4 · Pantalla (diseño, ajustado a las decisiones)

- Texto: "Hay 3 roles: Administrador, Cocinero y Repartidor. Cada persona tiene un solo rol." Botón principal "Agregar usuario".
- Tabla paginada: Nombre · Correo · Rol · Estado · Acciones (Editar, Activar / Desactivar).
- Tarjetas de roles: Administrador ("Todo: dashboard, pedidos, pagos, menú, platos y calorías, clientes, usuarios y configuración"), Cocinero ("Cocina (Kanban), etiquetas y producción del día. No ve pagos ni ventas."), Repartidor ("Solo sus entregas: recoger, llevar y marcar entregado.").
- Ventana Agregar / Editar: Nombre, Correo, Contraseña (obligatoria al crear; opcional al editar), Rol (radio, uno).
- Celular: tabla con Nombre y Acciones (`ust`).

## 5 · Contrato (`src/api/usuarios.contrato.ts`)

- `UsuarioEquipoDto = { id, nombre, correo, rol, activo, creadoEn }` (nunca la contraseña).
- `CrearUsuarioDto = { nombre 2–80, correo, contrasena, rol }`; `EditarUsuarioDto = { nombre?, correo?, contrasena?, rol? }`.
- Endpoints: `GET /admin/usuarios?pagina=&q=`, `POST /admin/usuarios`, `PUT /admin/usuarios/{id}`, `PATCH /admin/usuarios/{id}/estado` (`{ activo }`).
- Reglas: correo único (409); no se puede desactivar ni quitar el rol al **último administrador activo** ni a uno mismo (422); la contraseña de los usuarios nuevos sigue la política de la SPEC 20 (mínimo 12 caracteres); los usuarios de demostración conservan `12345` solo en el mock.

## 6 · Servidor mock

`db.usuariosEquipo` pasa a ser la fuente (semilla de `seed.ts`); el handler nunca devuelve `contrasena`; desactivar cierra la sesión de ese usuario.

## 7 · Pruebas

Correo duplicado, último administrador, auto-desactivación, contraseña ausente en respuestas, formulario, responsive.

## 8 · Criterios de aceptación

- Un usuario desactivado no puede ingresar (403 `USUARIO_INACTIVO`).

## 9 · Backend

`BACKEND.md` §2 Usuarios del equipo.

## 10 · Pendientes

- Confirmar la política de contraseñas para usuarios nuevos (propuesta: ≥ 12 caracteres).
