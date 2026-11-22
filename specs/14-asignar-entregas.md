# SPEC 14 · Asignar entregas

> Estado: **implementada** (21-nov-2026) · Depende de: 12 · Guía: `specs/00-guia-specs.md` · Diseño: "Asignar entregas"

## 1 · Objetivo

El administrador toma los pedidos que cocina terminó y decide: entrega directa (el cliente recoge en el local) o delivery con un repartidor.

## 2 · Alcance

**Entra:** endpoints de asignación, funcionalidad `asignar` del módulo `entregas`, `/asignar-entregas`.

## 3 · Roles

Solo `administrador`.

## 4 · Pantalla (diseño)

- Texto: "Aquí llegan los pedidos que cocina ya terminó de preparar. Elige Entrega directa si el cliente lo recoge en el local, o Delivery para asignar un repartidor."
- "Listos para entregar" con contador; tarjetas: Pedido · franja · tipo, cliente, Plato, Dirección, Referencia, Nota; botones "Entrega directa" y "Delivery". Vacío: "No hay pedidos listos para entregar."
- Ventana "Asignar repartidor": "Pedido <código> · elige quién lo llevará al cliente." con lista de repartidores activos; "Cancelar" y "Asignar".
- Sondeo cada 15 s.
- Celular: tarjetas en 1 columna (`entg`).

## 5 · Contrato (`src/api/entregas.contrato.ts`)

- `PedidoListoDto = { id, codigo, franja, tipoEntrega, cliente, plato, direccion | null, referencia | null, nota }`; `RepartidorDto = { id, nombre }`.
- Endpoints: `GET /admin/entregas/listos`, `GET /admin/repartidores?activos=true`, `POST /admin/entregas/{id}/entrega-directa` (→ `entregado`), `POST /admin/entregas/{id}/asignar` (`{ repartidorId }` → `en_camino`).
- Reglas: solo pedidos `listo`; el repartidor debe existir, tener rol `repartidor` y estar activo (422); 409 si el pedido ya no está listo.

## 6 · Servidor mock

Handlers sobre `db.pedidos` y `db.usuariosEquipo`; `exigirRol(["administrador"])`.

## 7 · Pruebas

Entrega directa, asignar, repartidor inactivo o con otro rol, 409, ventana (teclado, Escape), sondeo.

## 8 · Criterios de aceptación

- Asignar a Jorge Ruiz hace que el pedido aparezca en Mis entregas de `repartidor2@`.

## 9 · Backend

`BACKEND.md` §12 Entregas.

## 10 · Pendientes

- ¿Un pedido de recojo puede ir por delivery (el diseño permite elegir ambos)?
