# SPEC 12 · Cocina y etiqueta del táper

> Estado: **implementada** (21-nov-2026) · Depende de: 10 · Guía: `specs/00-guia-specs.md` · Diseño: "Cocina (Kanban)" y "Etiqueta del táper"

## 1 · Objetivo

La cocina ve solo los pedidos con pago confirmado, sirve los gramos que indica cada tarjeta, avanza cada pedido (Empezar → Marcar listo) e imprime la etiqueta del táper.

## 2 · Alcance

**Entra:** endpoints de cocina, módulo `cocina`, `/cocina` con vista Kanban y vista tabla, ventana de etiqueta 80 × 100 mm imprimible.
**No entra:** impresora térmica directa (decisión 13).

## 3 · Roles

`cocinero` y `administrador`. **No ve pagos ni ventas** (el DTO de cocina no trae datos de pago ni montos).

## 4 · Pantalla (diseño)

- Texto: "Aquí solo llegan pedidos con pago confirmado. Sirve los gramos que indica cada tarjeta."
- Selector de vista: KANBAN / TABLA. Filtro por horario (franja) en chips o `select`.
- Kanban: columnas **Por preparar · En cocina · Listo** con contador; columnas plegables; tarjeta con código · franja, tipo de entrega, "ALERGIA: …" visible aunque esté plegada, detalle desplegable: Plato (gramos), Carbohidratos (gramos), Bebida, Ensalada, Cubiertos, Alergias, Notas; botón siguiente ("Empezar" / "Marcar listo") y "Etiqueta" en Listo. Vacío: "Sin pedidos".
- Tabla paginada: Pedido · Cliente · Plato · Carbohidratos · Bebida · Ensalada · Cubiertos · Alergias · Notas · Estado · Acciones.
- Etiqueta (ventana "Vista previa de etiqueta · 80 × 100 mm"): AMBROSÍA + código, cliente, entrega · franja, dirección y "Ref.:", ALERGIAS, NOTAS, plato y carbohidrato con gramos, bebida, ensalada, cubiertos; botones "Imprimir" y "Cerrar".
- Sondeo cada 15 s.
- Celular: columnas en 2 (`kkan`) o 1; selector de franja como `select`.

## 5 · Contrato (`src/api/cocina.contrato.ts`)

- `PedidoCocinaDto = { id, codigo, franja, tipoEntrega, cliente, alergias, nota, plato: { nombre, gramos }, carbohidrato: { nombre, gramos }, bebida, ensalada, cubiertos, etapa: "por_preparar" | "en_cocina" | "listo_para_entregar" }` (etapa calculada, `CEREBRO.md` §12.1).
- `EtiquetaDto = PedidoCocinaDto + { direccion | null, referencia | null }`.
- Endpoints: `GET /admin/cocina/pedidos?franja=`, `POST /admin/cocina/pedidos/{id}/empezar`, `POST /admin/cocina/pedidos/{id}/listo`, `GET /admin/cocina/pedidos/{id}/etiqueta`.
- Reglas: solo pedidos con pago confirmado. Empezar: `recibido → en_cocina`. Listo: recojo `en_cocina → listo_para_recoger`; delivery queda `en_cocina` y guarda `listoEnCocinaEn`. 409 si no corresponde.

## 6 · Infraestructura

`ServicioImpresion` (puerto) con adaptador del navegador `impresion-navegador.ts` (`window.print()`), hoja de estilos `@page { size: 80mm 100mm; margin: 0 }` y `data-no-imprimir` en el resto de la página.

## 7 · Pruebas

Transiciones, 403 a repartidor, DTO sin datos de pago, Kanban (mover, plegar), tabla, filtro por franja, etiqueta (contenido y llamada a imprimir con fake), sondeo, responsive.

## 8 · Criterios de aceptación

- Un pedido confirmado en Pagos aparece en "Por preparar" en ≤ 15 s.
- La etiqueta impresa cabe en 80 × 100 mm.

## 9 · Backend

`BACKEND.md` §10 Cocina.

## 10 · Pendientes

- ¿El cocinero puede retroceder un estado por error?
