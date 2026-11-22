# SPEC 09 · Clientes

> Estado: **implementada** (21-nov-2026) · Depende de: 05 · Guía: `specs/00-guia-specs.md` · Diseño: "Clientes" y ficha del cliente

## 1 · Objetivo

El administrador (nutricionista) ve a todos los clientes registrados en la app y revisa la ficha de cada uno: datos, alergias, lo que no le gusta, su control de hoy, comentarios e historial de pedidos.

## 2 · Alcance

**Entra:** recurso `clientes` (solo lectura), módulo `clientes`, `/clientes` y `/clientes/[id]` (ficha en página o ventana, según el diseño: panel lateral `pfd`).
**No entra:** editar datos del cliente.

## 3 · Roles

Solo `administrador`.

## 4 · Pantalla (diseño)

- Texto: "Aquí ves a todos los clientes registrados en la app: cuándo se registraron, su objetivo y su último pedido. Entra a cada ficha con "Ver" para revisar alergias, comentarios y el historial de pedidos."
- Tabla paginada: Fecha registro · Cliente · Edad · IMC · Objetivo · Último pedido · Control hoy · Ver. Buscador por nombre.
- Ficha: iniciales, nombre, "Cliente desde …"; Sexo, Talla, Peso, Objetivo, Comidas al día; Alergias; "No le gusta · no agregar"; Control Diario Calórico hoy; pestañas **Comentarios** (fecha + texto, "Ver más") e **Historial** (Pedido · Plato · Fecha · Total, "Ver más").
- Celular: tabla con Cliente y Ver; ficha a pantalla completa.

## 5 · Contrato (`src/api/clientes.contrato.ts`)

- `ClienteResumenDto = { id, nombre, registradoEn, edad, imc, objetivo, ultimoPedidoEn | null, controlHoy: { hecho, almuerzoKcal | null } }`.
- `ClienteFichaDto = ClienteResumenDto + { sexo, tallaCm, pesoKg, comidasPorDia, alergias, noMeGusta, comentarios: { fecha, texto }[], historial: { codigo, plato, fecha, totalCentimos }[] }` (historial y comentarios paginados con "Ver más").
- Endpoints: `GET /admin/clientes?pagina=&q=`, `GET /admin/clientes/{id}`, `GET /admin/clientes/{id}/pedidos?pagina=`, `GET /admin/clientes/{id}/comentarios?pagina=`.

## 6 · Servidor mock

`db.clientes` con la semilla del diseño (`// TODO:` de la BD; los datos vienen de perfil, plan y control de la web del cliente); handler con `exigirRol(["administrador"])`; `[id]` inexistente → 404.

## 7 · Privacidad

Datos de salud (Ley N.° 29733): solo el administrador; nada de datos del cliente en URLs salvo el `id`; la ficha no se cachea más de lo que dure la sesión (limpiar la caché de Query al cerrar sesión).

## 8 · Pruebas

Mapeadores, handler (404, 403), tabla, buscador, ficha y pestañas, "Ver más", responsive.

## 9 · Criterios de aceptación

- La ficha muestra alergias y "no le gusta" tal como los guardó el cliente.

## 10 · Backend

`BACKEND.md` §7 Clientes (lee datos que crea la web del cliente: perfil, plan, control, pedidos).

## 11 · Pendientes

- **P7** del cerebro (origen y edición de comentarios).
