# SPEC 08 · Menú del día

> Estado: **implementada** (21-nov-2026) · Depende de: 07 · Guía: `specs/00-guia-specs.md` · Diseño: "Menú del día"
>
> **Ampliada por la SPEC 24** (25-nov-2026): las secciones son una por categoría de plato y se pueden agregar categorías.

## 1 · Objetivo

El administrador elige qué platos del catálogo se ofrecen hoy en la app del cliente y los activa o desactiva si se acaban.

## 2 · Alcance

**Entra:** recurso `menu-del-dia` del admin, módulo `menu-del-dia`, `/menu-del-dia`.
**No entra:** menús de otros días (pendiente si se programa a futuro).

## 3 · Roles

Solo `administrador`.

## 4 · Pantalla (diseño)

- Texto: "Elige qué platos del catálogo se ofrecen hoy en la app. Agrega platos a cada sección, mira su detalle con el ojo y usa el interruptor para activarlos o desactivarlos si se acabaron."
- Secciones: Menús - Almuerzos · Carbohidratos · Ensaladas · Bebidas naturales · con stevia (cada una con nota y botón "Agregar").
- Fila por plato: nombre + meta (kcal, precio) · ojo (detalle de solo lectura, `VentanaDetallePlato` de `platos`) · papelera (quitar, con confirmación) · interruptor (activo / agotado).
- Vacío por sección: "Aún no hay platos en esta sección."
- Agregar: ventana con buscador del catálogo filtrado por la categoría de la sección.
- Celular: filas compactas (`mrow`), botones de 32 px con `aria-label`.

## 5 · Contrato (`src/api/menu-del-dia.contrato.ts`)

- `MenuDelDiaAdminDto = { dia, secciones: { id: "almuerzos" | "carbohidratos" | "ensaladas" | "bebidas", nombre, nota, platos: { platoId, nombre, kcal, precioCentimos, activo }[] }[] }`.
- Endpoints: `GET /admin/menu-del-dia?dia=`, `POST /admin/menu-del-dia/{seccion}/platos` (`{ platoId }`), `DELETE /admin/menu-del-dia/{seccion}/platos/{platoId}`, `PATCH /admin/menu-del-dia/{seccion}/platos/{platoId}` (`{ activo }`).
- Reglas: el plato debe ser de la categoría de la sección; sin duplicados (409).

## 6 · Servidor mock

`db.menuDelDia` por día de Lima con la semilla del diseño (`// TODO:` de la BD); handler con `exigirRol(["administrador"])`.

## 7 · Dominio, aplicación, infraestructura

Entidades `MenuDelDia`, `SeccionMenu`; casos `obtenerMenuDelDia`, `agregarPlatoASeccion`, `quitarPlatoDeSeccion`, `cambiarDisponibilidad`.

## 8 · Pruebas

Reglas del handler (categoría, duplicado, 403), interruptor, quitar con confirmación, agregar desde el buscador, responsive.

## 9 · Criterios de aceptación

- Desactivar un plato lo marca como agotado al instante (aviso "Desactivado · <plato>").

## 10 · Backend

`BACKEND.md` §6 Menú del día. Alimenta `GET /menu/del-dia` de la web del cliente (solo platos activos).

## 11 · Pendientes

- **P8** del cerebro (publicar el menú o cambio inmediato).
- ¿Se pueden preparar menús de días futuros?
