# SPEC 01 · Base

> Estado: **implementada** (21-nov-2026) · Depende de: — · Guía: `specs/00-guia-specs.md` · Cerebro: §1, §3, §8

## 1 · Objetivo

Tener el proyecto `ambrosia-admin` funcionando con la misma base técnica que `ambrosia-frontend`, listo para recibir los módulos del admin.

## 2 · Alcance

**Entra:** copia adaptada de configuración (`package.json`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.mts`, `next.config.ts`, Prettier, `.nvmrc`, `.gitignore`, `pnpm-workspace.yaml`, `.env.example`, `.claude/launch.json`), `public/images/logo/`, `src/styles/`, `src/shared/`, raíz de `src/app/`, `AGENTS.md`, usuarios del equipo en `src/mock-server/seed.ts`, `git init` en `main`.
**No entra:** contrato de API y resto del servidor mock (SPEC 03), componentes propios del admin (SPEC 02), módulos.

## 3 · Lo que se cambió respecto al frontend

| Pieza                             | Cambio                                                                                                   |
| --------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `package.json`                    | nombre `ambrosia-admin`; `dev` y `start` con `-p 3005`; sin `leaflet`, `react-leaflet`, `@types/leaflet` |
| `.claude/launch.json`             | puerto 3005                                                                                              |
| `eslint.config.mjs`               | `MODULOS` = los 14 módulos del admin (`CEREBRO.md` §3); sin reglas de Leaflet                            |
| `next.config.ts`                  | `img-src 'self' data: blob:` (sin OpenStreetMap); `Permissions-Policy` con `geolocation=()`              |
| `styles/tokens/breakpoints.ts`    | nuevo `escritorioAmplio: 1536` (2xl); aumentación de tipos en `theme-types.d.ts`                         |
| `shared/hooks/use-dispositivo.ts` | devuelve `movil · tablet · escritorio · escritorioAmplio`                                                |
| `shared/config/routes.ts`         | rutas del admin                                                                                          |
| `shared/config/env.ts`            | escenario mock `demo` (único por ahora)                                                                  |
| `shared/textos/comunes.textos.ts` | nombre "Ambrosía · Administración" y descripción del diseño                                              |
| `src/app/page.tsx`                | `PantallaPendiente` provisional (la SPEC 04 pone la redirección por rol)                                 |
| `src/mock-server/seed.ts`         | `USUARIOS_EQUIPO_DEMO` con los 5 usuarios y `ROLES_EQUIPO` (con `// TODO:` de la API)                    |

## 4 · Criterios de aceptación

- [x] `pnpm install`, `pnpm typecheck`, `pnpm lint` y `pnpm test` en verde (30 archivos, 162 pruebas).
- [x] `useDispositivo` probado en 375, 767, 768, 1199, 1200, 1280, 1535, 1536 y 1920 px.
- [x] Sin referencias a módulos, `@/api` ni `@/mock-server` desde `shared/` o `styles/`.

## 5 · Backend

Nada nuevo. `BACKEND.md` §1 documenta las convenciones comunes.

## 6 · Supuestos y pendientes

- La tipografía para 2xl (tamaños por variante) la define la SPEC 02.
- Las piezas de `shared/componentes` pensadas para la web del cliente (`PlatoKcal`, `HojaDecorativa`, `TarjetaOpcionRadio`) se quedan; la SPEC 19 borra las que ninguna pantalla use.
