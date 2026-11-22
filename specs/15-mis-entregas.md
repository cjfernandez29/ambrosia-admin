# SPEC 15 · Mis entregas

> Estado: **implementada** (21-nov-2026) · Depende de: 14 · Guía: `specs/00-guia-specs.md` · Diseño: "Mis entregas"

## 1 · Objetivo

El repartidor ve solo los pedidos asignados a él, llama al cliente si lo necesita y marca cada uno como entregado.

## 2 · Alcance

**Entra:** endpoints del repartidor, funcionalidad `mis-entregas` del módulo `entregas`, `/mis-entregas`. Pensada primero para celular.

## 3 · Roles

Solo `repartidor`.

## 4 · Pantalla (diseño)

- Indicadores: "Por entregar" y "Entregados hoy".
- Tarjetas: Pedido <código>, estado (En camino), cliente, Plato, Dirección, Referencia; botones "Llamar" (enlace `tel:`) y "Marcar entregado" (principal, con confirmación). Vacío: "No tienes entregas pendientes."
- Sondeo cada 15 s.

## 5 · Contrato

- `EntregaRepartidorDto = { id, codigo, estado, cliente: { nombre, telefono }, plato, direccion, referencia }`.
- Endpoints: `GET /admin/mis-entregas?dia=`, `POST /admin/mis-entregas/{id}/entregado`.
- Reglas: el pedido debe estar asignado al repartidor de la sesión (`reglas/permisos.ts` `exigirRepartidorDelPedido`, si no 404 para no revelar pedidos ajenos) y en `en_camino`.

## 6 · Seguridad

El teléfono del cliente solo se muestra al repartidor asignado y mientras el pedido está en camino.

## 7 · Pruebas

Solo ve lo suyo, pedido ajeno 404, marcar entregado, teléfono `tel:` validado (solo dígitos y `+`), responsive en 375 px.

## 8 · Criterios de aceptación

- `repartidor1@` no ve las entregas de `repartidor2@`.

## 9 · Backend

`BACKEND.md` §12 Entregas (repartidor).

## 10 · Pendientes

- El diseño calcula un "Cobrar" (efectivo) que contradice "sin efectivo": no se implementa salvo que el dueño lo pida.
