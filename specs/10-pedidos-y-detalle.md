# SPEC 10 · Pedidos y detalle de pedido

> Estado: **implementada** (21-nov-2026) · Depende de: 06, 07, 09 · Guía: `specs/00-guia-specs.md` · Diseño: "Pedidos" y "Detalle de pedido"

## 1 · Objetivo

El administrador ve todos los pedidos del día, los filtra por estado, los busca y abre el detalle de cada uno para revisar el plato en gramos, la entrega, el pago y cambiar su estado.

## 2 · Alcance

**Entra:** recurso `pedidos` del admin (núcleo compartido por las specs 11 a 16), `reglas/estados-pedido.ts` del mock, módulo `pedidos`, `/pedidos` y `/pedidos/[id]`.
**No entra:** confirmar pagos (SPEC 11), acciones de cocina (12) y de reparto (14, 15), aunque el detalle muestra su estado.

## 3 · Roles

Solo `administrador`.

## 4 · Estados (diseño)

Estados compartidos con la web del cliente: `recibido`, `en_cocina`, `en_camino`, `listo_para_recoger`, `entregado` + `pago.estado` (`por_confirmar`, `confirmado`, `rechazado`) + `listoEnCocinaEn`. La pantalla muestra la **etapa** de `CEREBRO.md` §12.1 (`calcularEtapaPedido` en el dominio de `pedidos`). Secuencias: delivery `recibido → en_cocina → (listoEnCocinaEn) → en_camino → entregado`; recojo `recibido → en_cocina → listo_para_recoger → entregado`. Solo se avanza con el pago confirmado. Transiciones válidas en `reglas/estados-pedido.ts` del mock y en el dominio (para habilitar botones). Código `AM-NNNN`.

## 5 · Pantallas (diseño)

- `/pedidos`: filtros por estado en chips con contador (Todos + cada estado; `select` cuando no caben), buscador, tabla paginada: Código · Cliente (con "ALERGIAS" y "NOTA") · Plato · Entrega (Delivery / Recojo) · Franja · Pago (método, "pend.") · Estado · Total. Vacío: "No hay pedidos con estos filtros." El filtro vive en `?estado=&q=&pagina=` (validado).
- `/pedidos/[id]`: código, cliente, estado; ALERGIAS y NOTAS destacadas; Plato con gramos, Carbohidratos con gramos, Bebida, Ensalada, Cubiertos, Extras; Entrega (tipo · franja, dirección); Repartidor; Pago (método, confirmado / rechazado); Total. Chips de estado para cambiarlo (solo transiciones válidas; sin estados si el pago no está confirmado o fue rechazado).
- Celular: tabla con Código, Cliente y Estado (`ord`); detalle a pantalla completa.

## 6 · Contrato (`src/api/pedidos-admin.contrato.ts`)

- `PedidoAdminDto = { id, codigo, dia, creadoEn, cliente: { id, nombre, telefono }, alergias, nota, plato: { nombre, gramos, carbohidrato: { nombre, gramos }, bebida, ensalada, cubiertos, extras }, tipoEntrega: "delivery" | "recojo", franja, direccion | null, referencia | null, repartidor: { id, nombre } | null, pago: { metodo, montoCentimos, numeroOperacion | null, capturaUrl, estado: "por_confirmar" | "confirmado" | "rechazado" }, estado: "recibido" | "en_cocina" | "en_camino" | "listo_para_recoger" | "entregado", listoEnCocinaEn | null, totalCentimos, historialEstados: { estado, en, usuarioId }[] }`.
- Endpoints: `GET /admin/pedidos?dia=&estado=&q=&pagina=`, `GET /admin/pedidos/{id}`, `PATCH /admin/pedidos/{id}/estado` (`{ estado }`), `GET /admin/pedidos/contadores-por-estado?dia=`.
- Errores: 404, 409 `TRANSICION_INVALIDA`.

## 7 · Servidor mock

`db.pedidos` con los pedidos del diseño (`// TODO:` de la BD), `reglas/estados-pedido.ts`, `calculos/porcion-en-gramos.ts` (SPEC 07). Cada cambio de estado guarda `usuarioId` (auditoría).

## 8 · Pruebas

Transiciones (todas las válidas e inválidas), filtros y búsqueda, `?estado=` inválido, detalle (404), cambio de estado, responsive.

## 9 · Criterios de aceptación

- El detalle nunca permite saltar a un estado no permitido.
- Las alergias se ven en la lista y en el detalle.

## 10 · Backend

`BACKEND.md` §8 Pedidos (admin) y tabla de equivalencia de estados con la web del cliente.

## 11 · Pendientes

- Ninguno (código y estados decididos el 21-nov-2026).
