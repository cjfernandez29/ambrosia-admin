# SPEC 18 · Suscripciones (bloqueada)

> Estado: **implementada** (21-nov-2026) · Depende de: 05 · Guía: `specs/00-guia-specs.md` · Diseño: "Suscripciones"

## 1 · Objetivo

La sección existe y se ve como en el diseño, pero bloqueada: "Este módulo todavía no está disponible porque aún no hay planes de suscripción."

## 2 · Alcance

**Entra:** módulo `suscripciones` (solo `componentes/`), `/suscripciones` con el aviso de bloqueo y la vista atenuada del diseño (planes y tabla Cliente · Plan · Días · Inicio · Fin · Estado) con datos de ejemplo fijos en los textos, sin interacción.
**No entra:** datos reales, contrato ni endpoints.

## 3 · Roles

Solo `administrador`. En el menú aparece atenuada; al tocarla muestra el aviso "Suscripciones estará disponible pronto" y no navega (SPEC 05). Entrando por URL se ve la pantalla bloqueada.

## 4 · Pruebas

Render del bloqueo, contenido no interactivo (`inert` / `aria-hidden` en la vista atenuada), 403 para otros roles por la guarda.

## 5 · Backend

Nada (se documentará cuando existan planes).

## 6 · Pendientes

- Definición de los planes de suscripción.
