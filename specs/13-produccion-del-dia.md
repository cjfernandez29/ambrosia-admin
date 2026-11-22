# SPEC 13 · Producción del día

> Estado: **implementada** (21-nov-2026) · Depende de: 12 · Guía: `specs/00-guia-specs.md` · Diseño: "Producción del día"

## 1 · Objetivo

La cocina sabe cuántas porciones preparar hoy y cuántos gramos de cada componente necesita, con lo ya preparado.

## 2 · Alcance

**Entra:** endpoint de producción, módulo `produccion`, `/produccion`.

## 3 · Roles

`cocinero` y `administrador`.

## 4 · Pantalla (diseño)

- Indicadores: "Total porciones a preparar" y "Porciones preparadas".
- Filtro "Plato de comida" (todos o un plato).
- Tabla paginada: Comida · Porciones · Total del día (gramos sumados de cada componente: plato, carbohidratos, ensaladas, bebidas).
- Celular: tabla con Comida y Total (`prt`).

## 5 · Contrato (`src/api/produccion.contrato.ts`)

- `ProduccionDelDiaDto = { dia, porcionesAPreparar, porcionesPreparadas, componentes: { nombre, porciones, gramosTotales, gramosPendientes }[] }`.
- Endpoint: `GET /admin/produccion?dia=&plato=&pagina=`.
- Cálculo (servidor): suma de gramos de cada componente de los pedidos con pago confirmado del día; "preparadas" = pedidos `listo`, `en_camino` o `entregado`.

## 6 · Servidor mock

`calculos/produccion.ts` sobre `db.pedidos`; handler con `exigirRol(["administrador", "cocinero"])`.

## 7 · Pruebas

Cálculo con pedidos en distintos estados, filtro por plato, 403 a repartidor, pantalla.

## 8 · Criterios de aceptación

- Al marcar un pedido como listo en Cocina, "Porciones preparadas" sube.

## 9 · Backend

`BACKEND.md` §11 Producción.

## 10 · Pendientes

Ninguno.
