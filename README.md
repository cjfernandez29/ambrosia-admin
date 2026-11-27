# ambrosia-admin

Web de administración de **Ambrosía**: pedidos, pagos y cocina en un solo lugar, para el equipo (administrador, cocinero y repartidor). Usa **el mismo backend** que la web del cliente (`../ambrosia-frontend`).

- Arquitectura, roles y reglas: [`CEREBRO.md`](CEREBRO.md)
- Reglas para el asistente de IA: [`CLAUDE.md`](CLAUDE.md)
- Lo que debe ofrecer el backend, endpoint por endpoint: [`specs-backend/admin/BACKEND.md`](specs-backend/admin/BACKEND.md)
- Contrato tipado con el backend: [`specs-backend/admin/contrato-api.md`](specs-backend/admin/contrato-api.md) · backend de la web de usuario: [`specs-backend/frontend/`](specs-backend/frontend)

## Requisitos

- Node 24 (`.nvmrc`)
- pnpm 12.6.0 (nunca npm ni yarn)

## Empezar

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Se abre en `http://localhost:3005`. Mientras no exista el backend se usan **datos mock** (`NEXT_PUBLIC_USAR_MOCKS=true`): un servidor simulado en el navegador (`src/mock-server/`) que valida la sesión, el rol y las reglas igual que lo hará el backend real.

## Variables de entorno

| Variable                      | Valores                                                  | Por defecto | Qué hace                                                              |
| ----------------------------- | -------------------------------------------------------- | ----------- | --------------------------------------------------------------------- |
| `NEXT_PUBLIC_USAR_MOCKS`      | `true` · `false`                                         | `true`      | Datos del servidor mock (`true`) o del backend real (`false`).        |
| `NEXT_PUBLIC_RETRASO_MOCK_MS` | `0` a `5000`                                             | `300`       | Retraso simulado de los adaptadores mock, en milisegundos.            |
| `NEXT_PUBLIC_ESCENARIO_MOCK`  | `demo`                                                   | `demo`      | Estado inicial del servidor mock.                                     |
| `NEXT_PUBLIC_URL_API`         | URL `https` (o `http://localhost` en desarrollo) o vacía | vacía       | URL base del backend. Obligatoria con `NEXT_PUBLIC_USAR_MOCKS=false`. |
| `NEXT_PUBLIC_URL_METRICAS`    | URL `https` o vacía                                      | vacía       | Destino de las Web Vitals (`sendBeacon`). Vacía = no se envía nada.   |
| `URL_CDN`                     | URL `https` o vacía (solo servidor)                      | vacía       | `assetPrefix` de Next para servir `/_next/static` desde una CDN.     |

No hay secretos en variables `NEXT_PUBLIC_*`.

## Usuarios de demostración (solo con mocks)

| Correo                       | Rol           | Pantalla inicial |
| ---------------------------- | ------------- | ---------------- |
| `administrador@ambrosia.com` | Administrador | `/dashboard`     |
| `cocinero@ambrosia.com`      | Cocinero      | `/cocina`        |
| `repartidor1@ambrosia.com`   | Repartidor    | `/mis-entregas`  |
| `repartidor2@ambrosia.com`   | Repartidor    | `/mis-entregas`  |
| `repartidor3@ambrosia.com`   | Repartidor    | `/mis-entregas`  |

Contraseña de todos: `12345`. Viven en `src/mock-server/seed.ts` y no existen en el backend real. Los usuarios que se crean desde **Usuarios y roles** solo guardan su contraseña en memoria: tras recargar la página no pueden ingresar.

## Qué hace cada rol

| Rol             | Ve                                                                                                                                                                            |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `administrador` | Dashboard, Pedidos, Pagos por confirmar, Menú del día, Platos y calorías, Clientes, Suscripciones (bloqueada), Cocina, Asignar entregas, Producción, Usuarios y Configuración |
| `cocinero`      | Cocina (Kanban / tabla y etiqueta del táper) y Producción del día. No ve pagos ni ventas.                                                                                     |
| `repartidor`    | Solo sus entregas (Mis entregas).                                                                                                                                             |

El menú oculta lo que el rol no puede usar, la guarda de ruta lo redirige a su pantalla inicial y el servidor mock responde 403 `SIN_PERMISO`.

### Recorrido de prueba de un pedido

1. **Administrador** → _Pagos por confirmar_ → **Confirmar pago** (o _Rechazar_ con motivo).
2. **Cocinero** → _Cocina_ → **Empezar** → **Marcar listo** → **Etiqueta** → _Imprimir_ (80 × 100 mm).
3. **Administrador** → _Asignar entregas_ → **Entrega directa** (recojo) o **Delivery** y elegir repartidor.
4. **Repartidor** → _Mis entregas_ → **Marcar entregado**.

Las pantallas con pedidos nuevos se actualizan solas cada 15 s. Para volver a los datos iniciales del mock, borra la clave `ambrosia-admin:servidor-mock:v1` del `localStorage` del navegador y recarga.

## Estructura

```
src/
├─ app/            rutas delgadas: (publico)/ingresar · (admin)/<pantalla> · (desarrollo)/sistema-diseno
├─ modulos/        un módulo por área (autenticacion, navegacion, dashboard, pedidos, pagos, menu-del-dia,
│                  platos, clientes, suscripciones, usuarios, configuracion, cocina, produccion, entregas)
│                  dominio/ · aplicacion/ · infraestructura/{mappers,mocks} · componentes/ · tests/ · index.ts
├─ api/            contrato con el backend (DTO + Zod + endpoints)
├─ mock-server/    backend simulado (db, semillas, handlers, reglas)
├─ shared/         componentes, hooks, utils, config y pruebas comunes
└─ styles/         tema MUI (tokens, componentes, tema claro)
```

Cambiar a backend real = escribir los adaptadores `http/` de cada módulo (mismo mapeador) y poner `NEXT_PUBLIC_USAR_MOCKS=false` (SPEC 20). Cada punto donde irá una API lleva un `// TODO:` con el endpoint de `specs-backend/admin/BACKEND.md`.

## Comentarios en el código

El código no lleva comentarios. La única excepción es `// TODO: <qué falta>` donde se va a conectar una API del backend real.

## Comandos

```bash
pnpm dev             # desarrollo en :3005
pnpm build
pnpm lint
pnpm typecheck
pnpm test
pnpm test:vigilar
pnpm test:cobertura  # ≥ 90 % en dominio, aplicación, shared/utils, api y mock-server
pnpm verificar       # typecheck + lint + test
pnpm analizar        # build con webpack y reporte de @next/bundle-analyzer
pnpm audit
```

## Rendimiento: pruebas en celular y redes lentas

- **Lighthouse móvil**: `pnpm build && pnpm start`, abrir Chrome DevTools → Lighthouse → «Mobile» → «Performance» en `/cocina`, `/pagos` y `/dashboard`.
- **Red y CPU lentas**: DevTools → Network «Slow 4G» y Performance → CPU «4× slowdown». Cada pantalla debe mostrar su esqueleto con la forma final, sin saltos de diseño.
- **Celular real**: `pnpm dev` y abrir `http://<IP-de-tu-PC>:3005` desde un celular en la misma red. La IP debe estar en `allowedDevOrigins` de `next.config.ts`.
- **Cabeceras e imágenes**: en Network, `/images/logo/*` debe traer `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` y las imágenes de `next/image` se sirven como `image/avif`.
- **Tamaño de los chunks**: `pnpm analizar` abre el reporte del bundle; compara antes y después de cada cambio grande.

## Seguridad en resumen

- Todo lo que entra se valida con Zod; nada de `dangerouslySetInnerHTML`; nada sensible en `localStorage` (ni contraseñas ni tokens).
- Cabeceras: CSP, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `X-Robots-Tag: noindex, nofollow`.
- Las capturas de pago solo se muestran como `<img>` y solo desde `https:`, `blob:` o `data:image/`.
- Bloqueo del correo tras 5 intentos fallidos durante 15 minutos; sesión de 12 horas.
