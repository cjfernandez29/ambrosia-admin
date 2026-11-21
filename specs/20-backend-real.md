# SPEC 20 · Conexión con el backend real

> Estado: **pendiente** (espera el backend) · Depende de: 19 + backend publicado · Guía: `specs/00-guia-specs.md` · Cerebro: §8 "Fase backend"

## 1 · Objetivo

Cambiar los datos mock por el backend de Ambrosía sin tocar dominio, aplicación ni componentes: solo adaptadores `http/`, sesión y seguridad del servidor de Next.

## 2 · Requisitos previos

- Backend que cumple `BACKEND.md` (mismo backend que la web del cliente, rutas `/admin/...`).
- Pendientes P1–P8 del cerebro resueltos.
- Usuarios reales del equipo creados en el backend (los de `12345` no existen en producción).

## 3 · Cliente HTTP

`shared/infraestructura/http-client.ts` como en la SPEC 16 del frontend: `credentials: "include"`, `X-CSRF-Token` en mutaciones, tiempo límite 15 s, errores tipados (401 → cierra sesión; 403 → aviso "No tienes permiso"; 429 → aviso de bloqueo), reintento solo en GET.

## 4 · Autenticación real

- `POST /admin/sesion` → cookie `HttpOnly; Secure; SameSite=Strict`. Sin tokens en `localStorage`.
- `src/proxy.ts`: rutas de `(admin)` sin cookie → `/ingresar?volver=`; `/ingresar` con cookie → `/`.
- Política de contraseñas para usuarios nuevos (SPEC 17).

## 5 · Seguridad del servidor de Next

CSP con nonce por petición, origen del backend en `connect-src` e `img-src` (capturas de pago con URL firmada), `X-Robots-Tag`.

## 6 · Cambios por módulo

Un adaptador `http/` por puerto con el **mismo mapeador**; las pruebas de contrato corren contra ambos. Se quitan los `// TODO:` resueltos.

## 7 · Cierre

`NEXT_PUBLIC_USAR_MOCKS=false`, borrar `src/mock-server/`, verificar que el bundle de producción no lo incluye.
