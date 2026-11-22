# SPEC 11 · Pagos por confirmar

> Estado: **implementada** (21-nov-2026) · Depende de: 10 · Guía: `specs/00-guia-specs.md` · Diseño: "Pagos por confirmar"

## 1 · Objetivo

El administrador revisa cada pago (Yape, Plin o transferencia) con su captura, confirma o rechaza, y con eso el pedido pasa a cocina o se avisa al cliente.

## 2 · Alcance

**Entra:** endpoints de pagos del admin, módulo `pagos`, `/pagos`.
**No entra:** el aviso real al cliente (lo hace el backend).

## 3 · Roles

Solo `administrador`.

## 4 · Pantalla (diseño)

- Texto: "Todos los pagos se revisan a mano: Yape, Plin o transferencia a cuenta. Mira que el monto y el número de operación coincidan con lo que llegó. Recién al confirmar, el pedido pasa a cocina."
- Tarjetas de pagos pendientes: hora, cliente, CAPTURA PAGO (imagen ampliable), Plato, Método de pago, Monto, Nº de pedido, botones "Confirmar pago" (principal) y "Rechazar" (con confirmación). Vacío: "No hay pagos por confirmar."
- "Pagos confirmados" con selector de día: tabla paginada Código pedido · Cliente · Pago · Total.
- Sondeo cada 15 s de los pendientes; contador accesible (`aria-live`).
- Celular: tarjetas en 1 columna (`payg`); tabla con Código y Total.

## 5 · Contrato (`src/api/pagos-admin.contrato.ts`)

- `PagoPendienteDto = { pedidoId, codigo, hora, cliente, plato, metodo, montoCentimos, numeroOperacion | null, capturaUrl }`.
- Endpoints: `GET /admin/pagos/pendientes`, `POST /admin/pagos/{pedidoId}/confirmar`, `POST /admin/pagos/{pedidoId}/rechazar` (`{ motivo? }` ≤ 200), `GET /admin/pagos/confirmados?dia=&pagina=`.
- Reglas: solo pedidos `recibido` con `pago.estado = por_confirmar` (409 si ya se resolvió: dos administradores a la vez); confirmar → `pago.estado = confirmado` (etapa Por preparar); rechazar → `pago.estado = rechazado` (el pedido sigue `recibido`). Cuando el cliente reenvía la captura, el pago vuelve a `por_confirmar` y reaparece aquí. Ambos guardan usuario y hora.

## 6 · Servidor mock

Handler sobre `db.pedidos` con `exigirRol(["administrador"])`; capturas como imágenes de semilla en `public/` o `data:` pequeñas (`// TODO:` URL firmada del backend). Al confirmar/rechazar se invalida `["pedidos"]`.

## 7 · Seguridad

La captura se muestra solo como `<img>` (sin abrir en otra pestaña con `target` inseguro); al llegar el backend, URL firmada de corta duración y el origen en `img-src`.

## 8 · Pruebas

Handler (confirmar, rechazar, doble resolución 409, 403), tarjetas, confirmación de rechazo, sondeo con temporizadores simulados, tabla de confirmados.

## 9 · Criterios de aceptación

- Confirmar muestra "Pago confirmado · <código> enviado a cocina" y el pedido aparece en Cocina.
- Rechazar muestra "Pago rechazado · se avisa al cliente".

## 10 · Backend

`BACKEND.md` §9 Pagos (admin).

## 11 · Pendientes

- **P5** del cerebro (número de operación).
- ¿Motivo de rechazo obligatorio y visible para el cliente?
