# SPEC 00 · Decisiones de reconciliación

> Estado: **vigente** · Repositorio: `ambrosia-backend`, `ambrosia-frontend` y `ambrosia-admin` · Fecha: 2026-11-27, revisada el 2026-11-28

Decisiones R1–R20 tomadas al cruzar las specs 01–21. Mandan sobre cualquier spec que diga otra cosa. Si una spec y este archivo no coinciden, se corrige la spec.

## Integración web ↔ backend

R1. **Mismo origen.** Cada web sirve `/api/v1/*` desde su propio origen con `rewrites` de `next.config.ts` hacia `URL_BACKEND`, una variable de servidor. Así:
- las cookies `__Host-at`, `__Host-rt` y `csrf_token` son del origen de la web;
- `src/proxy.ts` puede ver la cookie;
- el JavaScript de la web lee `csrf_token`;
- `NEXT_PUBLIC_URL_API` pasa a ser la ruta relativa `/api/v1`;
- CORS queda solo como defensa: `CORS_ORIGENES` lista los orígenes de las webs, que en producción son los mismos que envían `Origin`;
- `connect-src 'self'` basta en la CSP.

R2. **Desarrollo.** Cliente en `http://localhost:3004` y admin en `http://127.0.0.1:3005`, para que no compartan cookies. Ambos apuntan con `rewrites` a `http://localhost:4000`. Los navegadores tratan `localhost` y `127.0.0.1` como contextos seguros, así que las cookies `__Host-`/`Secure` funcionan en http local.

R3. **sendBeacon** de métricas: el `Blob` se envía como `text/plain;charset=UTF-8`, a la ruta relativa `/api/v1/metricas-web` (mismo origen). El backend acepta lo que ya envían las webs:
- `nombre`: string ≤ 32
- `valor`: ≥ 0
- `id`: ≤ 128
- `calificacion`: opcional
- `ruta`: ≤ 512, normalizada en el servidor

R4. **Códigos de error nuevos en las webs.**
- Admin: `TOKEN_VENCIDO`, `CSRF_INVALIDO`, `ARCHIVO_INVALIDO`.
- Cliente: `TOKEN_VENCIDO`, `CSRF_INVALIDO`, `CREDENCIALES_INVALIDAS`, `SIN_PERMISO`, `DEMASIADOS_INTENTOS`, `ARCHIVO_INVALIDO`.

En los dos, un 401 `TOKEN_VENCIDO` se resuelve dentro del cliente HTTP con un solo `POST /api/v1/auth/refresh` compartido entre peticiones concurrentes (promesa única) y después se repite la petición original una vez. Si el refresh falla, se trata como `NO_AUTENTICADO`.

R5. **`ProveedorSesion.iniciarConGoogle(credencial)`** recibe la credencial del botón de Google Identity Services (script oficial con `next/script` `lazyOnload`, sin dependencia nueva). La CSP agrega `https://accounts.google.com/gsi/client` en `script-src`, y `https://accounts.google.com` en `frame-src` y `connect-src`.

## Contratos (corrigen las specs)

R6. **Ids de configuración** (franjas, zonas, puntos y métodos) siguen `^[a-z0-9:-]{1,40}$` en las dos webs. El id de franja es `HH:mm-HH:mm`.

R7. **`LocalRecojoDto.direccion`** admite 160 caracteres. `lat`/`lng` del punto de recojo son obligatorios si el estado es `activo`; la base los deja anulables para los `proximamente`.

R8. **Máximo de zonas: 20** en los dos contratos. El cliente baja de 30 a 20.

R9. **`notaCocina`** pasa a texto seguro: sin `<`, `>` ni caracteres de control.

R10. **Macros con un decimal.** El admin las valida con `Math.abs(v*10 - Math.round(v*10)) < 1e-9` (arregla el error de coma flotante).

R11. **IMC.** La columna es `Decimal(7,1)` desde la migración `0001_inicial` de la SPEC 03 (el repositorio es nuevo, no hace falta una migración aparte).

R12. **Multipart de `POST /pedidos`.** Campos `datos` (JSON de `CrearPedidoDto`) y `comprobante`. **`POST /reclamaciones`**: campos `hoja` y `adjuntos`.

R13. **Precio en el catálogo.** `precio_centimos` es por 100 g/ml (o por porción si hay `porcionFija`), como define el admin. La semilla demo usa los precios del admin. Los números de referencia de la porción son los de spec-12, y spec-13 se alinea con ellos. Queda como pendiente del dueño revisar los precios reales (P4).

R14. **Carlos de demo.** 85 kg enteros, en la semilla y en las pruebas e2e. Las funciones puras se prueban también con 85.5 kg (referencia A de spec-10).

## Backend interno (corrigen spec-01, spec-02 y spec-03)

R15. **CEREBRO §3.1.** Los puertos públicos (`application/public/`) pueden ser de lectura (`Consulta*`) o de comando (`Comandos*`, `Revocador*`, `Cuentas*`). Los de comando aceptan el `ContextoTransaccion` del llamador. Siguen prohibidos los imports internos entre módulos.

R16. **CEREBRO §6.** `CREDENCIALES_INVALIDAS` también se usa en `POST /sesion/google` cuando el token es inválido. Se agrega el código `SERVICIO_NO_DISPONIBLE` (503) para Google o Nominatim caídos y para `statement_timeout` (57014). Se agrega a las dos webs (R4).

R17. **spec-02.**
- `UnidadDeTrabajo` anidada con `AsyncLocalStorage`: reutiliza la transacción activa.
- `CacheMemoria` acepta `{ maximo }`.
- Puerto público de `archivos`: `RecepcionImagenes` (recibir) y `ConsultaArchivos` (`obtener(id)`, `estados(ids)`, `urlFirmada(id, segundos)`). Evento `archivo.descartado`.
- `ServicioCorreo.enviar` admite `adjuntos?`. La carga de `correo.enviar` es `{ plantilla, recursoId }`, sin PII.
- Los datos de un evento admiten además texto corto no personal (motivo de rechazo ≤ 200).
- `pg-boss` con `max: 4` conexiones.
- Nueva variable `COOKIE_SECRETO`.
- Tiempo límite por petición de 9 s (las webs cortan a 10 y 15 s).

R18. **Puertos públicos.** Hace falta una tabla única (spec-02 §5.1 nueva) con cada puerto: módulo, métodos, quién lo usa y en qué spec se define. Los nombres usados en specs 04–18 se unifican a esa tabla.

R19. **Una sola migración inicial.** Todo el esquema (incluidos `sesiones.iniciada_en` de spec-04, `imc Decimal(7,1)` de spec-10 y las columnas `proveedor_*` de spec-17) vive en `0001_inicial` de la SPEC 03. spec-03 §14 "Migraciones posteriores" solo lista las de rendimiento (`00NN_perf`, SPEC 18).

R20. **Rutas.** `/admin/repartidores` pertenece a spec-06 (su TODO `repositorio-entregas-mock.ts:19` se cita allí). El historial del mes incluye el pedido de hoy.
