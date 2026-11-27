# SPEC 20 · Conexión con el backend real

> Estado: **pendiente** (espera el backend) · Depende de: 19 + backend publicado · Guía: `00-guia-specs.md` · Cerebro: `ambrosia-admin/CEREBRO.md` §8 "Fase backend"

## 1 · Objetivo

Cambiar los datos mock por el backend de Ambrosía sin tocar dominio, aplicación ni componentes: solo adaptadores `http/`, sesión y seguridad del servidor de Next.

## 2 · Requisitos previos

- Backend que cumple `BACKEND.md` (mismo backend que la web del cliente, rutas `/admin/...`).
- Pendientes P1–P8 del cerebro resueltos.
- Usuarios reales del equipo creados en el backend (los de `12345` no existen en producción).

## 3 · Cliente HTTP

Ya existe `shared/infraestructura/http/cliente-http.ts` (SPEC 25): `credentials: "include"`, `AbortSignal.any([signal, AbortSignal.timeout(10 s)])`, reintento solo en GET ante 5xx, tiempo agotado o sin conexión, y errores con la forma de `ErrorApi` (`estado`, `codigo`, `mensaje`, `campos`) que `conErroresDeDominioAsync` traduce (401 → cierra sesión; 403 → aviso "No tienes permiso"; 429 → aviso de bloqueo). Falta agregar `X-CSRF-Token` en mutaciones y usarlo en cada adaptador `http/`.

### 3.1 · Rendimiento que el backend debe cumplir (SPEC 25)

Detalle en `BACKEND.md` §16: paginación `PaginaDto` en pagos pendientes, mis entregas y pedidos asignados; captura solo por `GET /admin/pagos/{id}/captura`; `ResumenDiaDto.contadores`; columnas mínimas por DTO; consultas sin N+1; índices de pedidos por `(usuario, fecha)`, `(estado, fecha)` y `(repartidor_id, fecha)` y de notificaciones por `(usuario, leida)`; cola de trabajos (notificaciones, etiquetas, comprobantes); Redis para menú del día, configuración y proveedor con invalidación al escribir; pool de conexiones; servidor en la misma región que la base; varias instancias sin estado (sesión en cookie); CDN para `/_next/static` y `/images` (`URL_CDN` como `assetPrefix`); Brotli en el proxy; timeouts hacia APIs externas; OpenTelemetry con trazas de peticiones lentas; endpoint de métricas para `NEXT_PUBLIC_URL_METRICAS`.

## 4 · Autenticación real

- `POST /admin/sesion` → cookie `HttpOnly; Secure; SameSite=Strict`. Sin tokens en `localStorage`.
- `src/proxy.ts`: rutas de `(admin)` sin cookie → `/ingresar?volver=`; `/ingresar` con cookie → `/`.
- Política de contraseñas para usuarios nuevos (SPEC 17).

## 5 · Seguridad del servidor de Next

CSP con nonce por petición, origen del backend en `connect-src` e `img-src` (capturas de pago con URL firmada), `X-Robots-Tag`. La CSP ya suma el origen de `URL_CDN` (scripts, estilos, fuentes e imágenes) y el de `NEXT_PUBLIC_URL_METRICAS` (`connect-src`).

## 6 · Cambios por módulo

Un adaptador `http/` por puerto con el **mismo mapeador**; las pruebas de contrato corren contra ambos. Se quitan los `// TODO:` resueltos.

## 7 · Cierre

`NEXT_PUBLIC_USAR_MOCKS=false`, borrar `src/mock-server/`, verificar que el bundle de producción no lo incluye.
