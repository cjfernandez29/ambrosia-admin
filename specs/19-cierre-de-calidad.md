# SPEC 19 · Cierre de calidad

> Estado: **implementada** (21-nov-2026) · Depende de: 06–18 · Guía: `specs/00-guia-specs.md`

## 1 · Objetivo

Dejar el admin listo para conectarse al backend: recorridos completos por rol, accesibilidad, 4 tamaños, rendimiento y seguridad revisados.

## 2 · Alcance

- `src/mock-server/tests/recorrido-completo.test.ts`: pago confirmado → cocina → listo → asignado → entregado, con los tres roles.
- Recorridos con teclado y lector de pantalla de cada pantalla.
- Revisión en 375, 768, 1280 y 1536 px.
- `X-Robots-Tag: noindex, nofollow` en `next.config.ts`.
- Herramienta de demo "Reiniciar datos" (solo con mocks, solo administrador). Se quitó en la SPEC 23.
- Borrar piezas de `shared/` que ninguna pantalla usa.
- `README.md` final (variables, escenario, usuarios de demo) y `src/api/README.md`.
- `pnpm audit`, revisión de dependencias, revisión de `// TODO:` (cada uno apunta a una sección de `BACKEND.md`).

## 3 · Criterios de aceptación

- Definición de terminado de la guía en todas las specs.
- `BACKEND.md` completo y consistente con `src/api/`.

## 4 · Backend

Revisión final de `BACKEND.md`.
