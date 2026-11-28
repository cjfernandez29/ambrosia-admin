# SPEC 21 · Pruebas de sistema y cierre del proyecto

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 00–20 · Reconciliación: SPEC 00 (`spec-00-reconciliacion.md`) · Cerebro: §5 (roles), §6 (errores), §7 (seguridad y Ley N.° 29733), §8 (rendimiento), §10 (pruebas), §11 (terminado), §13 (pendientes)

Esta spec no agrega endpoints, tablas ni reglas de negocio. Demuestra que el backend y las dos webs funcionan juntos, cierra la cobertura de cada endpoint y fija qué significa "proyecto terminado". La plantilla se adapta así:

| Sección de la plantilla | Aquí |
|---|---|
| 3 · Modelo de datos | Estado de partida: semilla y reloj |
| 4 · Dominio | Entorno de pruebas integral (`pnpm e2e:sistema`) |
| 5 · Casos de uso | Recorridos e2e del backend |
| 6 · Endpoints | Matriz de cobertura de los 103 endpoints |
| 7 · Infraestructura | Archivos, ayudantes y scripts de prueba |
| 10 · Uso en las webs | Pruebas de contrato y recorrido manual |
| 12 · Criterios de aceptación | Definición de terminado del proyecto y preparación de producción |

## 1 · Objetivo

Al terminar esta spec:

1. Un solo comando (`pnpm e2e:sistema`, en `ambrosia-backend`) levanta Postgres, Mailpit, el backend, las migraciones, la semilla demo y las dos webs contra el backend real (`NEXT_PUBLIC_USAR_MOCKS=false`) en `http://localhost:3004` (cliente) y `http://127.0.0.1:3005` (admin).
2. Cada endpoint del sistema tiene, como mínimo, una prueba e2e del backend, su caso 401, sus casos 403 por rol, su caso IDOR cuando aplica y una prueba de contrato en la web que lo consume.
3. Los recorridos de negocio completos (cliente nuevo → pedido → pago → cocina → entrega → notificaciones) pasan en Supertest sobre Testcontainers.
4. Las dos webs se recorren a mano, pantalla por pantalla, en cuatro anchos, sin errores de consola y con la sesión solo en cookies HttpOnly.
5. Los tres repos pasan sus comandos de verificación y el proyecto cumple la definición de terminado de §12.

## 2 · Alcance

**Entra**

- `docker-compose.yml` con el servicio `backend` (perfil `sistema`) y el script `scripts/e2e-sistema.ts` (`pnpm e2e:sistema`).
- Carpeta `test/e2e/sistema/` con la matriz de endpoints, la prueba de acceso generada desde la matriz, la prueba de Swagger y seis recorridos.
- Nombres definitivos de los archivos e2e de las specs que no los fijaron (§7.1).
- Script `test:contrato` y carpeta `src/api/tests/contrato/` en las dos webs (los crean las SPEC 19 y 20; aquí se fija qué deben cubrir).
- Lista de seguridad final, rendimiento final y comandos de los tres repos.
- Definición de terminado del proyecto y guía para preparar producción.

**No entra**

- Endpoints, tablas o reglas nuevas. Si una prueba de esta spec descubre un hueco, se corrige en la spec dueña del endpoint y se anota allí.
- Automatización del navegador (Playwright o similar): no está en la lista cerrada de dependencias. El recorrido de las webs es manual (§10.2).
- Pruebas de carga nuevas: las hace la SPEC 18. Aquí solo se repiten y se anota el cierre (§8).
- Despliegue real: plataforma, dominio y TLS siguen siendo el pendiente P3. §12.2 deja la receta.

## 3 · Modelo de datos (estado de partida)

No hay migraciones nuevas. Todas las pruebas parten de:

- **Esquema**: `0001_inicial` de la SPEC 03 (todo el esquema de v1) y las `00NN_perf` de la SPEC 18, aplicadas con `prisma migrate deploy`.
- **Semilla demo** (SPEC 03 §7.2, `pnpm db:semilla`):
  - Equipo con contraseña `Ambrosia-Demo-2026`:

    | Correo | Nombre | Rol |
    |---|---|---|
    | `administrador@ambrosia.com` | Ana Castillo | administrador |
    | `cocinero@ambrosia.com` | Luis Mendoza | cocinero |
    | `repartidor1@ambrosia.com` | Pedro Silva | repartidor |
    | `repartidor2@ambrosia.com` | Jorge Ruiz | repartidor |
    | `repartidor3@ambrosia.com` | Hugo Vega | repartidor |

  - Carlos Ramírez (`google_sub = "demo-carlos"`, 85 kg, plan 1789 kcal, teléfono `987000001`, alergia `Lechuga`, no me gusta `Cebolla`) con `AM-1024` de hoy en cocina y 5 pedidos entregados del mes.
  - 14 pedidos de hoy de otros clientes: 3 por confirmar, 1 rechazado, 2 por preparar, 2 en cocina, 2 listos, 2 en camino (repartidores 1 y 2) y 2 entregados.
  - Configuración de Chiclayo: 4 franjas (`12:00-12:30` … `13:30-14:00`), zona `chiclayo` a 500 céntimos, métodos `yape`, `plin` y `transferencia`, `hora_fin_pedidos = "11:00"`, `ignorar_horario = true`, `porcion_bebida_ml = 250`, teléfono `123 123 123`.
  - 13 platos `PLA001…PLA013` con los precios del admin (R13).
- **Reloj** en los e2e: `RelojFijo` en `2026-11-27T15:00:00.000Z` (10:00 en Lima, viernes). La semilla se corre con el mismo reloj, así que "hoy" es `2026-11-27`.
- **Google** en los e2e: `VerificadorGoogleFalso` (SPEC 05 §7.2), con `demo-<resto>` para crear clientes nuevos.
- **Geocodificación** en los e2e: `GeocodificadorFalso` de la SPEC 09 (`(-6.7686, -79.8456)` → `Avenida Luis Gonzales 1250`, Chiclayo).

## 4 · Entorno de pruebas integral

### 4.1 Piezas

| Pieza | Dónde | Puerto | Origen visto por el navegador |
|---|---|---|---|
| Postgres 16 | `docker-compose.yml` · `postgres` | 5432 | — |
| Mailpit | `docker-compose.yml` · `mailpit` | SMTP 1025 · web 8025 | `http://localhost:8025` |
| Backend | `docker-compose.yml` · `backend` (perfil `sistema`, imagen del `Dockerfile`) | 4000 | No se usa directo: solo a través de las webs |
| Web cliente | `ambrosia-frontend`, `next start` | 3004 | `http://localhost:3004` |
| Web admin | `ambrosia-admin`, `next start` | 3005 | `http://127.0.0.1:3005` |

Cada web sirve `/api/v1/*` desde su propio origen con `rewrites` hacia `URL_BACKEND=http://localhost:4000` (R1, R2). Por eso las cookies `__Host-at`, `__Host-rt` y `csrf_token` son de la web y las dos webs no comparten sesión (`localhost` ≠ `127.0.0.1`).

### 4.2 Servicio `backend` en Docker Compose

Se agrega al `docker-compose.yml` de la SPEC 01. Lleva el perfil `sistema`, así que `docker compose up -d` en desarrollo sigue levantando solo Postgres y Mailpit.

```yaml
services:
  backend:
    profiles: ["sistema"]
    build:
      context: .
    env_file:
      - .env.sistema
    ports:
      - "4000:4000"
    depends_on:
      postgres:
        condition: service_healthy
      mailpit:
        condition: service_started
    volumes:
      - almacen-sistema:/app/almacen
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://localhost:4000/api/v1/salud').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 5s
      timeout: 2s
      retries: 24

volumes:
  almacen-sistema:
```

El `Dockerfile` de la SPEC 01 debe crear `/app/almacen` con dueño `node` antes de `USER node`, para que el volumen nombrado herede los permisos.

### 4.3 `.env.sistema`

`pnpm e2e:sistema` lo genera en cada corrida (está en `.gitignore`). Parte del `.env` de desarrollo (claves JWT de `pnpm claves:generar`, `PII_*`, `COOKIE_SECRETO`, `GOOGLE_CLIENT_ID`) y sobrescribe:

| Variable | Modo manual | Modo `--contrato` |
|---|---|---|
| `NODE_ENV` | `development` | `test` (activa `VerificadorGoogleFalso`, SPEC 05 §7.2) |
| `DATABASE_URL` | `postgresql://ambrosia:ambrosia@postgres:5432/ambrosia?schema=public&connection_limit=10&pool_timeout=10` | igual |
| `CORS_ORIGENES` | `http://localhost:3004,http://127.0.0.1:3005` | igual |
| `CORREO_HOST` / `CORREO_PUERTO` | `mailpit` / `1025` | igual |
| `ARCHIVOS_DIRECTORIO` | `/app/almacen` | igual |
| `ARCHIVOS_URL_PUBLICA` | `http://localhost:3004/api/v1/archivos` | igual |
| `GOOGLE_CLIENT_ID` | obligatorio (cliente OAuth de pruebas con origen `http://localhost:3004` autorizado) | cualquiera |

`ARCHIVOS_URL_PUBLICA` apunta al origen de la web cliente: así las fotos de platos y las capturas firmadas pasan por el mismo `rewrite`. La CSP del admin agrega `http://localhost:3004` en `img-src` (SPEC 14 §10).

### 4.4 Variables de las webs

El script las pasa al `next build` y al `next start`. Las `rewrites` se resuelven al construir, así que `URL_BACKEND` debe existir en el build.

| Variable | Cliente | Admin |
|---|---|---|
| `NEXT_PUBLIC_USAR_MOCKS` | `false` | `false` |
| `URL_BACKEND` | `http://localhost:4000` | `http://localhost:4000` |
| `NEXT_PUBLIC_URL_API` | `/api/v1` | `/api/v1` |
| `NEXT_PUBLIC_URL_METRICAS` | `/api/v1/metricas-web` | `/api/v1/metricas-web` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | el mismo `GOOGLE_CLIENT_ID` del backend | — |

### 4.5 `pnpm e2e:sistema` (`scripts/e2e-sistema.ts`)

Script de `package.json` del backend: `"e2e:sistema": "tsx scripts/e2e-sistema.ts"`. Usa solo `node:child_process`, `node:fs` y `fetch` (sin dependencias nuevas).

| Opción | Efecto |
|---|---|
| (ninguna) | Modo manual: deja todo arriba hasta `Ctrl+C` |
| `--contrato` | Backend con `NODE_ENV=test`, corre `pnpm test:contrato` en las dos webs, lo apaga todo y sale con el código combinado |
| `--sin-construir` | Reutiliza los `.next/` existentes |
| `--detener` | Apaga webs y contenedores de una corrida anterior |

Pasos, en este orden:

1. Comprueba Node 22, pnpm, Docker y los repos hermanos (`RUTA_WEB_CLIENTE`, por defecto `../ambrosia-frontend`; `RUTA_WEB_ADMIN`, por defecto `../ambrosia-admin`). Comprueba que los puertos 3004, 3005, 4000, 5432, 1025 y 8025 están libres. Si algo falla, termina con un mensaje que dice qué falta.
2. En modo manual exige `GOOGLE_CLIENT_ID` en el `.env`; si no está, termina con "Configura GOOGLE_CLIENT_ID para ingresar como cliente".
3. `docker compose up -d --wait postgres mailpit`.
4. Deja la base limpia y sembrada desde el host (`DATABASE_URL` del `.env`, `localhost:5432`): `pnpm prisma migrate reset --force --skip-seed` y `pnpm db:semilla`.
5. Escribe `.env.sistema` (§4.3).
6. `docker compose --profile sistema up -d --build --wait backend`.
7. Espera `GET http://localhost:4000/api/v1/salud` = 200 (tiempo límite 90 s).
8. Salvo `--sin-construir`: `pnpm --dir <web> install --frozen-lockfile` y `pnpm --dir <web> build` en cada web, con las variables de §4.4.
9. Arranca `pnpm --dir <cliente> exec next start -p 3004 -H localhost` y `pnpm --dir <admin> exec next start -p 3005 -H 127.0.0.1`.
10. Espera `GET http://localhost:3004/api/v1/salud` y `GET http://127.0.0.1:3005/api/v1/salud` = 200. Esto prueba los `rewrites`.
11. Modo manual: imprime la tabla de URLs (cliente, admin, Mailpit, Swagger en `http://localhost:4000/api/docs`) y las cuentas demo de §3. Con `Ctrl+C` detiene las webs y corre `docker compose --profile sistema down`.
12. Modo `--contrato`: corre `pnpm --dir <cliente> test:contrato` y `pnpm --dir <admin> test:contrato` con `URL_BACKEND_CONTRATO=http://localhost:4000`, uno después del otro. Entre los dos vuelve a correr el paso 4, para que cada web parta de la semilla limpia. Al final apaga todo y sale con `0` solo si los dos pasaron.

En modo manual el cliente ingresa con una cuenta real de Google, así que entra como **cliente nuevo** (SPEC 05 §13): es justo el recorrido que hay que mirar. Los datos de Carlos se ven en el admin.

## 5 · Recorridos e2e del backend

Todos viven en `test/e2e/sistema/`, usan la app real sobre Testcontainers (Postgres + Mailpit) con la semilla y el reloj de §3, y corren con `pnpm test:e2e` (o solo ellos con `pnpm test:sistema`). Cada archivo arranca su propia app y su propia base.

Convenciones:

- `cliente(sub)` inicia sesión con `POST /sesion/google` y `Origin: http://localhost:3004`. `equipo(correo)` usa `POST /admin/sesion` y `Origin: http://127.0.0.1:3005`. Los dos guardan las cookies y mandan `X-CSRF-Token` en cada mutación (§7.2).
- `procesarCola()` entrega el outbox y corre los trabajos de `pg-boss` hasta vaciarlos (notificaciones, `imagenes.procesar`, `correo.enviar`). Las aserciones de "llega en < 5 s" usan `esperarHasta(fn, 5000)` sin `procesarCola()`, para probar el despachador real.
- `png10kb()` genera con `sharp` un PNG válido de 10 KB. `exeDisfrazado()` son 4 096 bytes que empiezan con `4D 5A 90 00`, nombre `captura.png` y `Content-Type: image/png`.

### 5.1 Recorrido del pedido completo (`recorrido-pedido.e2e-spec.ts`)

Un solo `it` por bloque, en orden; cada bloque depende del anterior. El cliente nuevo es `demo-mario` y repite los datos de Carlos para reutilizar los números de referencia (R14).

**A · Cliente nuevo**

| Paso | Petición | Esperado |
|---|---|---|
| A1 | `POST /sesion/google` `{ credencialGoogle: "demo-mario" }` | 200; `usuario.nombre = "Cliente mario"`; tres `Set-Cookie` (`__Host-at`, `__Host-rt` con `HttpOnly; Secure; SameSite=Strict; Path=/`; `csrf_token` sin `HttpOnly`); cabecera `X-CSRF-Token`; el cuerpo no contiene ningún token |
| A2 | `GET /me/perfil` | 200; `datosIniciales = null`; `consentimiento = null` |
| A3 | `POST /chat/init` `{ contexto: "PLAN_CALORICO", clientTime: "2026-11-27T10:00:00-05:00" }` | 200; `completado = true`; texto "Primero completa tu perfil." |
| A4 | `PUT /me/perfil/datos-iniciales` `{ anioNacimiento: 1973, sexo: "hombre", telefono: "987654321" }` | 200; `datosIniciales.telefono = "987654321"`. En la base, `clientes.telefono_cifrado` no contiene `987654321` y `telefono_hash` no es nulo |
| A5 | `POST /me/perfil/consentimientos` `{ version: "v1.0-2026-11", plataforma: "web", consentimientos: [terminos, privacidad, datos_salud, aviso_nutricional con aceptado: true] }` | 200; `consentimiento.version = "v1.0-2026-11"`; 1 fila en `consentimientos`; 1 `CONSENTIMIENTO_REGISTRADO` en `eventos_seguridad` |
| A6 | `POST /chat/init` `PLAN_CALORICO` y luego `POST /chat/message` con `85`, `180`, `Sedentario`, `No ❌`, `c`, `Sí ✅, guardar mis datos`, `Lechuga`, `Cebolla` | Cada respuesta pasa `esquemaMensajeResponseDto`. Antes de `Sí ✅…` no hay fila en `registros_nutricionales`. La última respuesta trae `completado = true`, los componentes `resumen_medidas`, `calendario_inteligente` y `plan_calorico`, y el botón `ir:/mi-plan` |
| A7 | `GET /me/medidas` | `edad 53`, `peso_kg 85`, `altura_cm 180`, `ger_kcal 1715`, `gasto_diario_kcal 2058`, objetivo `perder_15_por_ciento` con `calorias_objetivo_kcal 1789.03` |
| A8 | `GET /me/plan-calorico` | `gerKcal 1715`, `gastoTotalBaseKcal 2058`, `caloriasObjetivoKcal 1789`, `objetivo.clave = "bajar_15_12m"` |
| A9 | `GET /me/perfil` | `alergias ["Lechuga"]`, `noMeGusta ["Cebolla"]`, `datos.imc 26.2` |
| A10 | `POST /chat/init` `CONTROL_DIARIO` | Opciones de proteína `a) Normal · 1.2 g/kg (102 g al día)`, `b) Alta · 1.6 g/kg (136 g al día)`, `c) Muy alta · 2 g/kg (170 g al día)` |
| A11 | Mensajes `b`, `Sí`, `a`, `2`, `Correr moderado`, `60`, `No`, `Sí` | Línea "• correr · 60 min · moderada (+621 kcal)"; final con **2,679 kcal**, **2,410 kcal** y **964 kcal**; botón `ir:/menu-del-dia` |
| A12 | `GET /me/control-diario?fecha=2026-11-27` | `gastoTotalHoyKcal 2679`, `kcalActividad 621`, `almuerzoHoyKcal 964` |
| A13 | `GET /menu/del-dia` | `fecha "2026-11-27"`, `pedidosAbiertos true`, 11 ítems, ninguno con `tinte`, `alergenos` ni `ingredientes`; pasa el esquema nuevo de la SPEC 19 |
| A14 | `GET /menu/platos/<seco>` | `carbohidratoBase = <arroz>`; 3 carbohidratos, 3 bebidas, 2 ensaladas |
| A15 | `POST /menu/platos/<seco>/porcion` `{ carbohidrato: <arroz>, bebida: <chicha>, ensalada: <ensalada-mediana> }` | Seco 350 g · arroz 265 g · chicha 250 ml · ensalada 150 g; 867 kcal; P 63 · C 115 · G 17; precio 4180 (SPEC 12 §11.2, Carlos de la semilla) |
| A16 | `GET /config/entrega` | 4 franjas; `inmediata = null`; zona `chiclayo` con `costoDeliveryCentimos 500` |
| A17 | `GET /geo/direccion?lat=-6.7686&lng=-79.8456` y `PUT /me/direccion-entrega` `{ direccion: "Avenida Luis Gonzales 1250", referencia: "Frente al parque", lat: -6.7686, lng: -79.8456 }` | `zonaId = "chiclayo"` en las dos |
| A18 | `GET /pagos/datos` | 3 métodos: `yape`, `plin`, `transferencia` |
| A19 | `POST /pedidos` multipart: `datos` = `{ claveIdempotencia: K1, plato: { platoId: <seco>, carbohidrato: <arroz>, bebida: <chicha>, ensalada: <ensalada-mediana>, cubiertos: true, notaCocina: "Poca sal" }, entrega: { tipo: "delivery", franjaId: "12:30-13:00" }, metodoPago: "yape", comprobante: { origen: "captura_pago", nombre: "yape.png", tipo: "image/png", tamanoBytes: 10240 } }`, `comprobante` = `png10kb()`, cabecera `Idempotency-Key: K1` | 201; `estado "recibido"`, `estadoPago "por_confirmar"`, `codigo` mayor que el último código de la semilla; componentes iguales a A15; `subtotalCentimos 4180`, `costoEntregaCentimos 500`, `totalCentimos 4680`; `alergias ["Lechuga"]`; `metodoPago { id: "yape", nombre: "Yape" }`; `franja.id "12:30-13:00"`. Si la SPEC 12 corrige algún redondeo, mandan sus números (SPEC 13 §11.1) |
| A20 | `GET /me/pedidos/activo` | El mismo `id` y `codigo` |
| A21 | `GET /me/notificaciones` (con `esperarHasta`) | La primera es `Recibimos tu pedido` con `Tu pedido <codigo> está registrado. Te avisaremos cuando confirmemos tu pago.`; `noLeidas 1` |

**B · Administrador: pago**

| Paso | Petición | Esperado |
|---|---|---|
| B1 | `POST /admin/sesion` de Ana | 200, `rol "administrador"` |
| B2 | `GET /admin/contadores` | `{ pagosPorConfirmar: 4, porPreparar: 2, listos: 2 }` |
| B3 | `GET /admin/pagos/pendientes?tamano=12` | `total 4`; contiene el pedido de A19 con `metodo { id: "yape", nombre: "Yape" }` |
| B4 | `procesarCola()` y `GET /admin/pagos/<id>/captura` | 200; `capturaUrl` con `exp` y `firma` |
| B5 | `GET` a la ruta de `capturaUrl` | 200; `Content-Type: image/webp`; `X-Content-Type-Options: nosniff`; `Cache-Control: private, no-store` |
| B6 | `POST /admin/pagos/<id>/confirmar` | 200 `{ estado: "confirmado" }` |
| B7 | `GET /admin/contadores` | `{ pagosPorConfirmar: 3, porPreparar: 3, listos: 2 }` |
| B8 | Cliente: `GET /me/notificaciones` | Aparece `Confirmamos tu pago` en < 5 s |

**C · Cocinero**

| Paso | Petición | Esperado |
|---|---|---|
| C1 | `POST /admin/sesion` de Luis | 200, `rol "cocinero"` |
| C2 | `GET /admin/cocina/pedidos` | Contiene el pedido; sin `totalCentimos` ni `telefono`; trae las alergias y la nota `Poca sal` |
| C3 | `POST /admin/cocina/pedidos/<id>/empezar` | 200, `etapa "en_cocina"`; el cliente recibe `Tu pedido está en cocina` y `GET /me/pedidos/activo` da `estado "en_cocina"` |
| C4 | `GET /admin/cocina/pedidos/<id>/etiqueta` | 200, pasa `esquemaEtiquetaDto` del admin |
| C5 | `POST /admin/cocina/pedidos/<id>/listo` | 200, `etapa "listo_para_entregar"`; el cliente sigue en `en_cocina` (es delivery) |
| C6 | `GET /admin/pagos/pendientes` con la sesión de Luis | 403 `SIN_PERMISO` |

**D · Administrador: asignación**

| Paso | Petición | Esperado |
|---|---|---|
| D1 | `GET /admin/entregas/listos` | Contiene el pedido |
| D2 | `GET /admin/repartidores?activos=true` | `[Hugo Vega, Jorge Ruiz, Pedro Silva]` |
| D3 | `POST /admin/entregas/<id>/asignar` `{ repartidorId: <pedro> }` | 200, estado `en_camino`; el cliente recibe `Tu pedido va en camino` |
| D4 | Repetir D3 | 409 `CONFLICTO` "El pedido ya no está listo para entregar." |

**E · Repartidor**

| Paso | Petición | Esperado |
|---|---|---|
| E1 | `POST /admin/sesion` de Pedro y `GET /admin/mis-entregas` | Contiene el pedido con `cliente.telefono "+51987654321"` |
| E2 | `GET /admin/mis-entregas` con la sesión de Jorge | No contiene el pedido |
| E3 | `POST /admin/mis-entregas/<id>/entregado` con la sesión de Jorge | 404 `NO_ENCONTRADO` "El pedido no existe." |
| E4 | `POST /admin/mis-entregas/<id>/entregado` con la sesión de Pedro | 200 |
| E5 | `GET /admin/mis-entregas` de Pedro | Ya no contiene el pedido (ni su teléfono) |

**F · Cliente: cierre**

| Paso | Petición | Esperado |
|---|---|---|
| F1 | `GET /me/notificaciones` | Títulos, de la más reciente a la más antigua: `Pedido entregado`, `Tu pedido va en camino`, `Tu pedido está en cocina`, `Confirmamos tu pago`, `Recibimos tu pedido`; `noLeidas 5`; ninguna duplicada |
| F2 | `POST /me/notificaciones/<id de la primera>/leida` | 200; luego `noLeidas 4` |
| F3 | `GET /me/pedidos/activo` | `estado "entregado"` (sigue siendo el de hoy) |
| F4 | `GET /me/pedidos?mes=2026-11` | 1 pedido, el de hoy (R20) |
| F5 | Ana: `GET /admin/pedidos/<id>` | `historialEstados` = `recibido`, `en_cocina`, `en_camino`, `entregado`, en orden y con las horas del reloj |
| F6 | Ana: `GET /admin/pedidos/contadores-por-estado` | `total 16`; `entregado 3` |
| F7 | Ana: `GET /admin/clientes?q=mario` y la ficha | 1 cliente; ficha con `Cache-Control: no-store` y un `FICHA_CLIENTE_CONSULTADA` nuevo; `comentarios` contiene `Poca sal` |

### 5.2 Rechazo y reenvío del comprobante (`rechazo-y-reenvio.e2e-spec.ts`)

Cliente `demo-rosa` preparado con `prepararClienteListo` (§7.2): perfil completo, plan, control de hoy y dirección en Chiclayo.

1. Rosa crea un pedido (como A19) → 201, `estadoPago "por_confirmar"`.
2. Rosa: `POST /me/pedidos/<id>/comprobante` antes del rechazo → 409 `CONFLICTO` (`PagoNoRechazado`).
3. Ana: `POST /admin/pagos/<id>/rechazar` `{ motivo: "El monto no coincide" }` → 200 `{ estado: "rechazado" }`.
4. Ana: `GET /admin/pedidos/contadores-por-estado` → `pago_rechazado` sube de 1 a 2.
5. Rosa, en < 5 s: notificación `No pudimos confirmar tu pago` con `Revisa el pago de tu pedido <codigo>: El monto no coincide. Vuelve a subir la captura desde Mi pedido.`. `GET /me/pedidos/activo` → `estadoPago "rechazado"`, `motivoRechazo "El monto no coincide"`.
6. Rosa: `POST /me/pedidos/<id>/comprobante` con `exeDisfrazado()` → 422 `ARCHIVO_INVALIDO`; el pedido sigue `rechazado`.
7. Rosa: `POST /me/pedidos/<id>/comprobante` con `origen=foto_historial` y `png10kb()` → 200, `estadoPago "por_confirmar"`, `motivoRechazo null`.
8. Ana: `GET /admin/pagos/pendientes` → el pedido está otra vez; `GET /admin/pagos/<id>/captura` → una `capturaUrl` con otra clave de archivo.
9. `procesarCola()`: el comprobante anterior queda `descartado` (`archivo.descartado`) y su archivo ya no está en el almacén; `comprobantes_pago` tiene 2 filas para el pedido.
10. Ana confirma → 200; el flujo sigue como en §5.1 B6.

### 5.3 Idempotencia, doble pedido y horario (`idempotencia-y-horario.e2e-spec.ts`)

Clientes `demo-ines` y `demo-jose` preparados con `prepararClienteListo`.

| Caso | Esperado |
|---|---|
| Inés: `POST /pedidos` con clave `K1` | 201 |
| Inés: mismo cuerpo y `K1` | 200, mismo `id` y `codigo`; 1 fila en `pedidos`, 1 evento `pedido.creado`, 1 notificación `Recibimos tu pedido` |
| Inés: nueva clave `K2` | 409 `PEDIDO_YA_EXISTE` "Ya tienes un pedido para hoy." |
| José: clave `K1` (de Inés) | 409 `CONFLICTO` "Esa clave ya se usó en otro pedido." |
| José: `Idempotency-Key` distinta de `datos.claveIdempotencia` | 422 `VALIDACION` |
| José: dos `POST /pedidos` en paralelo con claves distintas | Uno 201 y otro 409 `PEDIDO_YA_EXISTE`; 1 fila |
| Cliente `demo-luz`: dos `POST /pedidos` en paralelo con la misma clave | Los dos con el mismo `id`; 1 fila |
| Pedidos cerrados: `ignorar_horario = false` y `hora_fin_pedidos = "11:00"` (SQL directo + `cache.invalidar("configuracion:")` con el proveedor `CACHE` de la app), `RelojFijo` en `2026-11-27T16:00:00.000Z` (11:00 Lima), cliente `demo-nora` listo | `POST /pedidos` → 422 `PEDIDOS_CERRADOS` "Ya cerramos los pedidos de hoy. Tu almuerzo de mañana te espera desde temprano. Si necesitas ayuda, llámanos al 123 123 123."; `GET /menu/del-dia` y `GET /config/entrega` → `pedidosAbiertos false` |
| Mismo estado, reloj en `2026-11-27T15:59:59.000Z` | Nora: 201 |
| Con los pedidos cerrados, Inés repite `K1` | 200 con el pedido original (no 422) |

### 5.4 Seguridad (`seguridad.e2e-spec.ts`)

| Caso | Pasos | Esperado |
|---|---|---|
| CSRF ausente | Para cada fila de la matriz con método distinto de `GET` y sin `@SinCsrf()`, con sesión válida del rol permitido y sin `X-CSRF-Token` (lo genera `matriz-acceso`, §7.1) | 403 `CSRF_INVALIDO`; un `CSRF_RECHAZADO` por petición |
| CSRF con otro valor u `Origin` ajeno | `X-CSRF-Token` distinto de la cookie; `Origin: https://malicioso.example` | 403 `CSRF_INVALIDO` |
| Reuso de refresh | Mario: reloj +16 min, `POST /auth/refresh` → 204 (rota). Luego el `__Host-rt` original → 401 `NO_AUTENTICADO` con cookies borradas | El `__Host-rt` nuevo → 401; el acceso vigente → 401 en la siguiente petición; 1 `REUSO_REFRESH` con `usuario_id` de Mario |
| Usuario desactivado ≤ 30 s | Dos apps (A y B) sobre la misma base. Hugo inicia sesión y usa sus cookies en las dos. Ana, en A, `PATCH /admin/usuarios/<hugo>/estado` `{ activo: false }` | En A: 401 `NO_AUTENTICADO` en la siguiente petición. En B: 401 tras entregar el evento de revocación o, como máximo, al avanzar el reloj de B 30 s (caché de sesión de la SPEC 04 §7.4). Nunca 200 después de 30 s |
| Bloqueo por 5 fallos | 4 `POST /admin/sesion` de Luis con contraseña mala | Cuatro 401 `CREDENCIALES_INVALIDAS`; la 5.ª → 429 `DEMASIADOS_INTENTOS` con `campos.reintentarEn = "2026-11-27T15:15:00.000Z"`; la 6.ª con la contraseña correcta → 429; 1 `CUENTA_BLOQUEADA`. Las peticiones llevan `X-Forwarded-For` distintos para no chocar con el throttle de 5/min por IP |
| IDOR de pedido ajeno | Mario: `POST /me/pedidos/<id de AM-1024 de Carlos>/comprobante`; `POST /me/notificaciones/<id de Carlos>/leida`; `POST /chat/sessions/<conversación de Carlos>/close` (la conversación la crea antes la prueba con la sesión de Carlos; la semilla demo no trae conversaciones, SPEC 03 §7.2); `POST /chat/message` con ese `session_id` | 404 `NO_ENCONTRADO` en las cuatro (nunca 403); nada cambió en la base |
| Repartidor con pedido ajeno | Jorge: `POST /admin/mis-entregas/<pedido en camino de Pedro>/entregado` | 404; el pedido sigue `en_camino` |
| Captura sin firma | `GET /api/v1/archivos/<clave de comprobante>` sin `exp` ni `firma`; con la `firma` cambiada en un carácter; con la URL válida y el reloj del almacén +301 s | 404 en los tres. La foto de un plato sin firma → 200 con `Cache-Control: public, max-age=31536000, immutable` |
| Archivo `.exe` disfrazado | `exeDisfrazado()` en `POST /pedidos`, `POST /me/pedidos/<id>/comprobante`, `PUT /admin/platos/<id>/foto` y `POST /reclamaciones` | 422 `ARCHIVO_INVALIDO` en los cuatro; ningún archivo nuevo queda `listo` |
| Rol cruzado | Cookies de Carlos en `GET /admin/sesion`; cookies de Ana en `GET /sesion` | 403 `SIN_PERMISO` |
| Error interno | Ruta de prueba registrada solo en esta suite que lanza `Error("boom")` | 500 `INTERNO` con `traceId`; el cuerpo no contiene `boom` ni la pila |
| Sin PII en logs | Pino en memoria durante toda la suite | No aparecen `987654321`, `987000001`, `mario@example.com` ni `Avenida Luis Gonzales` |
| Outbox sin PII | `SELECT datos FROM eventos_outbox` al final | Ningún valor con `@` ni con 9 dígitos seguidos |

### 5.5 Reclamación sin sesión (`reclamacion-correo.e2e-spec.ts`)

1. Sin cookies, `Origin: http://localhost:3004`: `POST /reclamaciones` multipart con `hoja` válida (consumidor con `correo: "mario@example.com"`, `numeroDocumento: "12345678"`) y un adjunto `foto.jpg` real → 201.
2. Respuesta: `numero "RC-2026-000001"`, `registradaEn "2026-11-27T15:00:00.000Z"`, `plazoRespuestaHasta "2026-12-22"` (15 días hábiles desde el día siguiente, sin sábados, domingos ni los feriados 8 y 9 de diciembre de la semilla), `correoCopia "mario@example.com"`. Pasa `esquemaConstanciaReclamacionDto` del cliente.
3. `procesarCola()` y la API de Mailpit (`GET /api/v1/search?query=to:mario@example.com`):
   - 1 correo con asunto `Copia de tu reclamo RC-2026-000001 · Libro de Reclamaciones de Ambrosía`, el número en el cuerpo y el documento enmascarado `*****678`.
   - 1 correo a `atencion@ambrosia.pe` con el documento completo y 1 adjunto `.webp`.
4. `reclamaciones.correo_enviado_en` ya no es `null`.
5. Segunda hoja → `RC-2026-000002`.
6. Como `ambrosia_app`: `UPDATE reclamaciones SET descripcion = 'x'` falla por permisos.

### 5.6 Concurrencia (`concurrencia.e2e-spec.ts`)

**Dos administradores confirman el mismo pago**

1. Ana crea un segundo administrador (`POST /admin/usuarios`, rol `administrador`) y los dos inician sesión.
2. Los dos envían a la vez `POST /admin/pagos/<uno de los 3 por confirmar>/confirmar`.
3. Esperado: uno 200 y otro 409 `CONFLICTO` "El pago ya fue resuelto por otra persona."; 1 fila de `auditoria` `pago.confirmado`, 1 evento `pago.confirmado` en el outbox y, tras `procesarCola()`, 1 notificación `Confirmamos tu pago` para ese cliente.

**50 pedidos simultáneos**

1. `prepararClientesListos(50)` inserta 50 clientes listos (§7.2) y `emitirSesionPrueba` les da cookies sin pasar por `POST /sesion/google` (evita el throttle de 5/min).
2. Se envían 50 `POST /pedidos` con `Promise.all`, cada uno con su clave y `X-Forwarded-For: 10.0.0.<n>`.
3. Esperado:
   - 50 respuestas 201 en menos de 10 s.
   - 50 códigos `AM-NNNN` distintos y consecutivos (máximo − mínimo = 49), todos mayores que el último de la semilla.
   - `SELECT count(*) FROM pedidos WHERE dia = '2026-11-27'` = 15 + 50.
   - 50 eventos `pedido.creado` y, tras `procesarCola()`, 50 notificaciones `Recibimos tu pedido`.

## 6 · Matriz de cobertura de endpoints

Fuente única: `test/e2e/sistema/matriz-endpoints.ts` (§7.1). Esta tabla es su copia legible; si cambian, manda el archivo y se actualiza la tabla.

**Leyenda**

- Roles: `adm` administrador · `coc` cocinero · `rep` repartidor · `cli` cliente · `púb` público.
- **E2E**: clave del archivo de §7.1. Todas las filas, además, las recorre `matriz-acceso`.
- **403**: roles con sesión válida que deben recibir 403 `SIN_PERMISO`.
- **401**: `sí` = sin cookies → 401 `NO_AUTENTICADO`. `—` = ruta pública.
- **IDOR**: `actor` = la ruta no recibe id de otro dueño; filtra por la sesión. `—` = no aplica (recurso del negocio, no de una persona).
- **Contrato**: `cli:<recurso>` = `ambrosia-frontend/src/api/tests/contrato/<recurso>.contrato-backend.test.ts`; `adm:<recurso>` = lo mismo en `ambrosia-admin`.

| # | Método | Ruta (`/api/v1`) | Roles | E2E | 403 | 401 | IDOR | Contrato |
|---|---|---|---|---|---|---|---|---|
| 1 | GET | `/salud` | púb | `salud` | — | — | — | — (lo usa `e2e:sistema`) |
| 2 | GET | `/archivos/*clave` | púb (foto) · firma (comprobante, adjunto) | `archivos` | — | — | Sin firma, firma alterada o vencida → 404 | `cli:menu` (`fotoUrl`), `adm:pagos-admin` (`capturaUrl`) |
| 3 | POST | `/metricas-web` | púb (`Origin` permitido) | `metricas-web` | — | — | — | `cli:metricas`, `adm:metricas` |
| 4 | GET | `/admin/metricas-web/resumen` | adm | `metricas-web` | coc, rep, cli | sí | — | — (ninguna web lo consume) |
| 5 | POST | `/auth/refresh` | púb (cookie `__Host-rt`) | `sesion-equipo`, `sesion-cliente` | — | Sin `__Host-rt` → 401 | Reuso → 401 y familia revocada | `cli:sesion`, `adm:sesion` |
| 6 | POST | `/admin/sesion` | púb | `sesion-equipo` | — | — | — | `adm:sesion` |
| 7 | GET | `/admin/sesion` | adm, coc, rep | `sesion-equipo` | cli | sí | — | `adm:sesion` |
| 8 | DELETE | `/admin/sesion` | púb (sesión opcional) | `sesion-equipo` | — | Sin cookies → 204 | — | `adm:sesion` |
| 9 | PUT | `/admin/me/contrasena` | adm, coc, rep | `sesion-equipo` | cli | sí | actor | `adm:cuenta` |
| 10 | POST | `/sesion/google` | púb | `sesion-cliente` | — | — | — | `cli:sesion` |
| 11 | GET | `/sesion` | cli | `sesion-cliente` | adm, coc, rep | sí | — | `cli:sesion` |
| 12 | DELETE | `/sesion` | púb (sesión opcional) | `sesion-cliente` | — | Sin cookies → 204 | — | `cli:sesion` |
| 13 | GET | `/admin/usuarios` | adm | `usuarios` | coc, rep, cli | sí | — | `adm:usuarios` |
| 14 | POST | `/admin/usuarios` | adm | `usuarios` | coc, rep, cli | sí | — | `adm:usuarios` |
| 15 | PUT | `/admin/usuarios/{id}` | adm | `usuarios` | coc, rep, cli | sí | — | `adm:usuarios` |
| 16 | PATCH | `/admin/usuarios/{id}/estado` | adm | `usuarios` | coc, rep, cli | sí | — | `adm:usuarios` |
| 17 | GET | `/admin/repartidores` | adm | `usuarios` | coc, rep, cli | sí | — | `adm:entregas` |
| 18 | GET | `/admin/configuracion` | adm | `configuracion` | coc, rep, cli | sí | — | `adm:configuracion` |
| 19 | PUT | `/admin/configuracion/pedidos` | adm | `configuracion` | coc, rep, cli | sí | — | `adm:configuracion` |
| 20 | PUT | `/admin/configuracion/franjas` | adm | `configuracion` | coc, rep, cli | sí | — | `adm:configuracion` |
| 21 | PUT | `/admin/configuracion/zonas` | adm | `configuracion` | coc, rep, cli | sí | — | `adm:configuracion` |
| 22 | PUT | `/admin/configuracion/puntos-recojo` | adm | `configuracion` | coc, rep, cli | sí | — | `adm:configuracion` |
| 23 | PUT | `/admin/configuracion/metodos-pago` | adm | `configuracion` | coc, rep, cli | sí | — | `adm:configuracion` |
| 24 | PUT | `/admin/configuracion/proveedor` | adm | `configuracion` | coc, rep, cli | sí | — | `adm:configuracion` |
| 25 | GET | `/admin/configuracion/feriados?anio=` | adm | `configuracion` | coc, rep, cli | sí | — | `adm:configuracion` |
| 26 | PUT | `/admin/configuracion/feriados?anio=` | adm | `configuracion` | coc, rep, cli | sí | — | `adm:configuracion` |
| 27 | GET | `/config/entrega` | púb | `configuracion` | — | — | — | `cli:pedido` |
| 28 | GET | `/config/proveedor` | púb | `configuracion`, `reclamaciones` | — | — | — | `cli:reclamaciones` |
| 29 | GET | `/pagos/datos` | cli | `configuracion` | adm, coc, rep | sí | — | `cli:pago` |
| 30 | GET | `/admin/platos` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:platos` |
| 31 | GET | `/admin/platos/siguiente-codigo` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:platos` |
| 32 | GET | `/admin/platos/{id}` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:platos` |
| 33 | POST | `/admin/platos` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:platos` |
| 34 | PUT | `/admin/platos/{id}` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:platos` |
| 35 | DELETE | `/admin/platos/{id}` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:platos` |
| 36 | PUT | `/admin/platos/{id}/foto` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:platos` |
| 37 | DELETE | `/admin/platos/{id}/foto` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:platos` |
| 38 | GET | `/admin/categorias-plato` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:platos` |
| 39 | POST | `/admin/categorias-plato` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:platos` |
| 40 | PUT | `/admin/categorias-plato/{id}` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:platos` |
| 41 | DELETE | `/admin/categorias-plato/{id}` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:platos` |
| 42 | GET | `/admin/menu-del-dia` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:menu-del-dia` |
| 43 | POST | `/admin/menu-del-dia/{seccion}/platos` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:menu-del-dia` |
| 44 | DELETE | `/admin/menu-del-dia/{seccion}/platos/{platoId}` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:menu-del-dia` |
| 45 | PATCH | `/admin/menu-del-dia/{seccion}/platos/{platoId}` | adm | `platos-y-menu` | coc, rep, cli | sí | — | `adm:menu-del-dia` |
| 46 | GET | `/me/perfil` | cli | `perfil` | adm, coc, rep | sí | actor | `cli:perfil` |
| 47 | POST | `/me/perfil/alergias` | cli | `perfil` | adm, coc, rep | sí | actor | `cli:perfil` |
| 48 | DELETE | `/me/perfil/alergias/{nombre}` | cli | `perfil` | adm, coc, rep | sí | actor | `cli:perfil` |
| 49 | POST | `/me/perfil/no-me-gusta` | cli | `perfil` | adm, coc, rep | sí | actor | `cli:perfil` |
| 50 | DELETE | `/me/perfil/no-me-gusta/{nombre}` | cli | `perfil` | adm, coc, rep | sí | actor | `cli:perfil` |
| 51 | PUT | `/me/perfil/datos-iniciales` | cli | `perfil` | adm, coc, rep | sí | actor | `cli:perfil` |
| 52 | POST | `/me/perfil/consentimientos` | cli | `perfil` | adm, coc, rep | sí | actor | `cli:perfil` |
| 53 | GET | `/me/direccion-entrega` | cli | `perfil` | adm, coc, rep | sí | actor | `cli:pedido` |
| 54 | PUT | `/me/direccion-entrega` | cli | `perfil` | adm, coc, rep | sí | actor | `cli:pedido` |
| 55 | GET | `/geo/direccion?lat=&lng=` | cli | `perfil` | adm, coc, rep | sí | — | `cli:pedido` |
| 56 | POST | `/me/medidas` | cli | `nutricion` | adm, coc, rep | sí | actor | `cli:medidas` |
| 57 | GET | `/me/medidas` | cli | `nutricion` | adm, coc, rep | sí | actor | `cli:medidas` |
| 58 | GET | `/me/plan-calorico` | cli | `nutricion` | adm, coc, rep | sí | actor | `cli:plan-calorico` |
| 59 | GET | `/me/control-diario?fecha=` | cli | `nutricion` | adm, coc, rep | sí | actor | `cli:control-diario` |
| 60 | GET | `/catalogo/ejercicios` | cli | `nutricion` | adm, coc, rep | sí | — | `cli:control-diario` |
| 61 | POST | `/chat/init` | cli | `chat` | adm, coc, rep | sí | actor | `cli:asistente` |
| 62 | POST | `/chat/message` | cli | `chat` | adm, coc, rep | sí | `session_id` ajeno → 404 | `cli:asistente` |
| 63 | POST | `/chat/sessions/{id}/close` | cli | `chat` | adm, coc, rep | sí | Conversación ajena → 404 | `cli:asistente` |
| 64 | GET | `/menu/del-dia?fecha=` | cli | `menu-cliente` | adm, coc, rep | sí | — | `cli:menu` |
| 65 | GET | `/menu/platos/{id}` | cli | `menu-cliente` | adm, coc, rep | sí | — | `cli:menu` |
| 66 | POST | `/menu/platos/{id}/porcion` | cli | `menu-cliente` | adm, coc, rep | sí | actor (metas del propio control) | `cli:menu` |
| 67 | POST | `/pedidos` | cli | `pedidos-cliente` | adm, coc, rep | sí | Clave de otro cliente → 409 `CONFLICTO` | `cli:pedidos` |
| 68 | GET | `/me/pedidos/activo` | cli | `pedidos-cliente` | adm, coc, rep | sí | actor | `cli:pedidos` |
| 69 | GET | `/me/pedidos?mes=` | cli | `pedidos-cliente` | adm, coc, rep | sí | actor | `cli:pedidos` |
| 70 | POST | `/me/pedidos/{id}/comprobante` | cli | `pedidos-cliente` | adm, coc, rep | sí | Pedido ajeno → 404 | `cli:pedidos` |
| 71 | GET | `/me/notificaciones` | cli | `notificaciones` | adm, coc, rep | sí | actor | `cli:notificaciones` |
| 72 | POST | `/me/notificaciones/{id}/leida` | cli | `notificaciones` | adm, coc, rep | sí | Notificación ajena → 404 | `cli:notificaciones` |
| 73 | GET | `/admin/pagos/pendientes` | adm | `pagos-admin` | coc, rep, cli | sí | — | `adm:pagos-admin` |
| 74 | GET | `/admin/pagos/{pedidoId}/captura` | adm | `pagos-admin` | coc, rep, cli | sí | — (la URL firmada se prueba en la fila 2) | `adm:pagos-admin` |
| 75 | POST | `/admin/pagos/{pedidoId}/confirmar` | adm | `pagos-admin` | coc, rep, cli | sí | — | `adm:pagos-admin` |
| 76 | POST | `/admin/pagos/{pedidoId}/rechazar` | adm | `pagos-admin` | coc, rep, cli | sí | — | `adm:pagos-admin` |
| 77 | GET | `/admin/pagos/confirmados` | adm | `pagos-admin` | coc, rep, cli | sí | — | `adm:pagos-admin` |
| 78 | GET | `/admin/pedidos` | adm | `operacion` | coc, rep, cli | sí | — | `adm:pedidos-admin` |
| 79 | GET | `/admin/pedidos/{id}` | adm | `operacion` | coc, rep, cli | sí | — | `adm:pedidos-admin` |
| 80 | PATCH | `/admin/pedidos/{id}/estado` | adm | `operacion` | coc, rep, cli | sí | — | `adm:pedidos-admin` |
| 81 | GET | `/admin/pedidos/contadores-por-estado` | adm | `operacion` | coc, rep, cli | sí | — | `adm:pedidos-admin` |
| 82 | GET | `/admin/cocina/pedidos` | adm, coc | `operacion` | rep, cli | sí | — | `adm:cocina` |
| 83 | POST | `/admin/cocina/pedidos/{id}/empezar` | adm, coc | `operacion` | rep, cli | sí | — | `adm:cocina` |
| 84 | POST | `/admin/cocina/pedidos/{id}/listo` | adm, coc | `operacion` | rep, cli | sí | — | `adm:cocina` |
| 85 | GET | `/admin/cocina/pedidos/{id}/etiqueta` | adm, coc | `operacion` | rep, cli | sí | — | `adm:cocina` |
| 86 | GET | `/admin/produccion` | adm, coc | `operacion` | rep, cli | sí | — | `adm:produccion` |
| 87 | GET | `/admin/entregas/listos` | adm | `operacion` | coc, rep, cli | sí | — | `adm:entregas` |
| 88 | POST | `/admin/entregas/{id}/entrega-directa` | adm | `operacion` | coc, rep, cli | sí | — | `adm:entregas` |
| 89 | POST | `/admin/entregas/{id}/asignar` | adm | `operacion` | coc, rep, cli | sí | — | `adm:entregas` |
| 90 | GET | `/admin/entregas/asignados` | adm | `operacion` | coc, rep, cli | sí | — | `adm:entregas` |
| 91 | GET | `/admin/mis-entregas` | rep | `operacion` | adm, coc, cli | sí | actor | `adm:entregas` |
| 92 | POST | `/admin/mis-entregas/{id}/entregado` | rep | `operacion` | adm, coc, cli | sí | Pedido de otro repartidor → 404 | `adm:entregas` |
| 93 | GET | `/admin/dashboard` | adm | `operacion` | coc, rep, cli | sí | — | `adm:dashboard` |
| 94 | GET | `/admin/contadores` | adm, coc, rep | `operacion` | cli | sí | — (contenido según el rol) | `adm:dashboard` |
| 95 | GET | `/admin/clientes` | adm | `clientes-admin` | coc, rep, cli | sí | — | `adm:clientes` |
| 96 | GET | `/admin/clientes/{id}` | adm | `clientes-admin` | coc, rep, cli | sí | — | `adm:clientes` |
| 97 | GET | `/admin/clientes/{id}/pedidos` | adm | `clientes-admin` | coc, rep, cli | sí | — | `adm:clientes` |
| 98 | GET | `/admin/clientes/{id}/comentarios` | adm | `clientes-admin` | coc, rep, cli | sí | — | `adm:clientes` |
| 99 | POST | `/reclamaciones` | púb (`Origin` permitido) | `reclamaciones` | — | — | — | `cli:reclamaciones` |
| 100 | DELETE | `/me` | cli | `perfil` (supresión, al final del archivo, con un cliente creado para la prueba) | adm, coc, rep | sí | actor | — (sin pantalla en v1) |
| 101 | GET | `/admin/reclamaciones` | adm | `reclamaciones-admin` | coc, rep, cli | sí | — | — (sin pantalla en v1) |
| 102 | GET | `/admin/reclamaciones/{id}` | adm | `reclamaciones-admin` | coc, rep, cli | sí | — | — |
| 103 | POST | `/admin/reclamaciones/{id}/respuesta` | adm | `reclamaciones-admin` | coc, rep, cli | sí | — | — |

Totales: 103 endpoints; 92 exigen sesión; 11 son públicos o de sesión opcional (filas 1, 2, 3, 5, 6, 8, 10, 12, 27, 28 y 99; la fila 2 exige firma para comprobantes y adjuntos). Toda mutación con sesión exige CSRF, salvo `/auth/refresh`, `/metricas-web` y `/reclamaciones` (`@SinCsrf()`, defendidas por `Origin`).

## 7 · Infraestructura de pruebas

### 7.1 Archivos e2e del backend

Las SPEC 01, 04, 05, 06, 16, 17 y 18 ya fijaron su archivo. Para las demás, el nombre se fija aquí:

| Clave | Archivo | Spec |
|---|---|---|
| `salud` | `test/e2e/salud.e2e-spec.ts` | 01 |
| `archivos` | `test/e2e/archivos.e2e-spec.ts` | 02 |
| `metricas-web` | `test/e2e/metricas-web.e2e-spec.ts` | 02 · 18 |
| `sesion-equipo` | `test/e2e/autenticacion/sesion-equipo.e2e-spec.ts` | 04 |
| `sesion-cliente` | `test/e2e/autenticacion/sesion-cliente.e2e-spec.ts` | 05 |
| `usuarios` | `test/e2e/equipo/usuarios.e2e-spec.ts` | 06 |
| `configuracion` | `test/e2e/configuracion/configuracion.e2e-spec.ts` | 07 |
| `platos-y-menu` | `test/e2e/catalogo/platos-y-menu.e2e-spec.ts` | 08 |
| `perfil` | `test/e2e/clientes/perfil.e2e-spec.ts` | 09 |
| `nutricion` | `test/e2e/nutricion/medidas-plan-control.e2e-spec.ts` | 10 |
| `chat` | `test/e2e/asistente/chat.e2e-spec.ts` | 11 |
| `menu-cliente` | `test/e2e/catalogo/menu-cliente.e2e-spec.ts` | 12 |
| `pedidos-cliente` | `test/e2e/pedidos/pedidos-cliente.e2e-spec.ts` | 13 |
| `notificaciones` | `test/e2e/notificaciones/notificaciones.e2e-spec.ts` | 13 |
| `pagos-admin` | `test/e2e/pagos/pagos-admin.e2e-spec.ts` | 14 |
| `operacion` | `test/e2e/pedidos/operacion.e2e-spec.ts` | 15 |
| `clientes-admin` | `test/e2e/clientes-admin.e2e-spec.ts` | 16 |
| `reclamaciones` | `test/e2e/reclamaciones.e2e-spec.ts` | 17 |

Archivos nuevos de esta spec, en `test/e2e/sistema/`:

| Archivo | Qué hace |
|---|---|
| `matriz-endpoints.ts` | Arreglo `MATRIZ` con una entrada por fila de §6: `{ metodo, ruta, roles, publica, csrf, ejemplo }`. `ejemplo` arma una petición válida (ids de la semilla, cuerpo mínimo) |
| `matriz-acceso.e2e-spec.ts` | Por cada entrada no pública: sin cookies → 401 `NO_AUTENTICADO`; con cada rol no permitido → 403 `SIN_PERMISO`; con un rol permitido y sin `X-CSRF-Token` (si `csrf`) → 403 `CSRF_INVALIDO`. Además compara `MATRIZ` con las rutas registradas en el `RoutesResolver`: una ruta registrada que falte en la matriz, o al revés, rompe la prueba |
| `swagger.e2e-spec.ts` | `GET /api/docs-json` (con `NODE_ENV=test`) trae exactamente las operaciones de `MATRIZ`, cada una con `summary`, esquema de respuesta 2xx, respuestas de error documentadas y `security` (cookie) cuando no es pública. Con `NODE_ENV=production`, `/api/docs` → 404 |
| `recorrido-pedido.e2e-spec.ts` | §5.1 |
| `rechazo-y-reenvio.e2e-spec.ts` | §5.2 |
| `idempotencia-y-horario.e2e-spec.ts` | §5.3 |
| `seguridad.e2e-spec.ts` | §5.4 |
| `reclamacion-correo.e2e-spec.ts` | §5.5 |
| `concurrencia.e2e-spec.ts` | §5.6 |

### 7.2 Ayudantes (`test/e2e/sistema/ayudantes/`)

| Archivo | Exporta |
|---|---|
| `app-sistema.ts` | `crearAppSistema({ reloj?, segundaInstancia? })`: levanta Postgres y Mailpit con Testcontainers, migra, siembra con el reloj, arranca la app con `RelojFijo`, `VerificadorGoogleFalso` y `GeocodificadorFalso`, y devuelve `{ app, http, prisma, reloj, cache, procesarCola, mailpit, cerrar }` |
| `sesion-http.ts` | `cliente(app, sub, opciones?)` y `equipo(app, correo, contrasena?)`: agente de Supertest con tarro de cookies, `Origin` de la web que toca y `X-CSRF-Token` automático en métodos que no son `GET` (se puede apagar con `{ sinCsrf: true }`) |
| `clientes-listos.ts` | `prepararClienteListo(app, sub)` (por API: sesión, datos iniciales, consentimientos, `POST /me/medidas` con las medidas de Carlos, chat `CONTROL_DIARIO` `b` + `No`, dirección en Chiclayo) y `prepararClientesListos(app, n)` (lo mismo por Prisma en una transacción, para la concurrencia) |
| `emitir-sesion.ts` | `emitirSesionPrueba(app, clienteId)`: usa el servicio de tokens de la app para crear familia y cookies sin pasar por Google ni por el throttle |
| `archivos.ts` | `png10kb()`, `jpgReal()`, `exeDisfrazado()`, `imagenDe6Mb()` |
| `mailpit.ts` | `buscarCorreos(para)` y `esperarCorreos(para, cantidad, ms)` contra la API HTTP de Mailpit |
| `esperar.ts` | `esperarHasta(fn, ms)`: reintenta cada 100 ms |
| `logs.ts` | Destino de Pino en memoria para buscar PII |

### 7.3 Scripts de `package.json`

| Repo | Script | Comando |
|---|---|---|
| backend | `test:sistema` | `jest --selectProjects e2e --runInBand test/e2e/sistema` |
| backend | `e2e:sistema` | `tsx scripts/e2e-sistema.ts` |
| cliente | `test:contrato` | `vitest run --config vitest.contrato.config.ts` |
| admin | `test:contrato` | `vitest run --config vitest.contrato.config.ts` |

`pnpm test` de las webs excluye `src/api/tests/contrato/**`: sin backend arriba no se pueden correr.

## 8 · Rendimiento final

La medición la define la SPEC 18 y su informe es `ambrosia-backend/PERF_BASELINE.md`. Al cierre:

1. Con el sistema completo (webs conectadas), se repite la SPEC 18 §5: `pnpm perf:preparar`, la carga con k6 (`perf/k6/carga.js`), `pnpm perf:explicar` y `pnpm perf:latencia-bd`.
2. `PERF_BASELINE.md` suma la columna "Cierre (SPEC 21)" junto a "Línea base" y "Después" en cada tabla, y la fecha y el commit de los tres repos.
3. Criterios (`perf/umbrales.ts`): lecturas p95 ≤ 200 ms, `POST /pedidos` p95 ≤ 500 ms, 0 respuestas 5xx, cada consulta crítica < 50 ms sin `Seq Scan` en tablas de más de 10 000 filas, `X-Consultas-Bd` igual con `tamano=1` y `tamano=50`.
4. Web Vitals: el recorrido manual (§10.2) llena `metricas_web`. `GET /admin/metricas-web/resumen?dias=1` debe mostrar filas de las dos webs (`app = cliente` y `app = admin`), lo que prueba el `sendBeacon` de mismo origen (R3). El p75 contra `webVitalsP75` solo se exige con 30 muestras por ruta: se mide en producción a los 7 días y se anota como pendiente en el informe.
5. Si algo empeoró respecto de "Después", no se cierra la spec: se diagnostica con la SPEC 18 §5.10–5.11.

## 9 · Seguridad final

Cada línea se marca con su evidencia (prueba, captura o comando). La lista sale de CEREBRO §7, §7.1 y de las decisiones R1–R5.

### 9.1 Backend

| # | Requisito | Evidencia |
|---|---|---|
| 1 | `GuardJwt` y `GuardRoles` globales; ninguna ruta sin `@Roles` salvo `@Publica()` | `matriz-acceso` (comparación con `RoutesResolver`) y SPEC 04 e2e 16 |
| 2 | Orden 401 → 403 → 422 → 404/409/422 | `matriz-acceso`: sin cookies y con cuerpo inválido → 401, no 422; rol prohibido y cuerpo inválido → 403 |
| 3 | Ajeno = 404, nunca 403 | §5.4 IDOR y repartidor |
| 4 | CSRF de doble envío en toda mutación con sesión; `Origin` en las `@SinCsrf()` | §5.4 y `matriz-acceso` |
| 5 | Cookies `__Host-at`/`__Host-rt` `HttpOnly; Secure; SameSite=Strict; Path=/`, sin `Domain`; `csrf_token` legible | §5.1 A1 y §10.2 DevTools |
| 6 | Ningún token en cuerpos JSON ni en logs | §5.1 A1, §5.4 logs |
| 7 | Refresh rotativo con detección de reuso por familia | §5.4 reuso |
| 8 | Bloqueo 5 fallos / 15 min; throttle general 100/min, 5/min en sesión y refresh, 30/min en `/geo/direccion`, 5/h en `/reclamaciones`, 30/min en el chat | §5.4 bloqueo; e2e de las SPEC 04, 05, 09, 11 y 17 |
| 9 | Usuario desactivado o con rol cambiado pierde el acceso en ≤ 30 s | §5.4 |
| 10 | `ValidationPipe` con `whitelist`, `forbidNonWhitelisted`, `forbidUnknownValues`; cuerpo JSON ≤ 1 MB | Campo extra → 422 en los e2e de cada spec; cuerpo de 1,1 MB → 413 en `seguridad` |
| 11 | Archivos por firma, ≤ 5 MB, nombre del servidor, re-codificados a WebP sin EXIF | §5.4 `.exe`; SPEC 02 e2e; `exiftool` sobre un WebP generado no muestra GPS |
| 12 | Capturas y adjuntos solo por URL firmada de 300 s con `nosniff` y `private, no-store` | §5.4 captura sin firma; §5.1 B5 |
| 13 | `helmet` activo; CORS solo con `CORS_ORIGENES` y `credentials: true` | `seguridad`: `Origin: https://malicioso.example` sin `Access-Control-Allow-Origin`; cabeceras de helmet presentes |
| 14 | Prisma sin `$queryRawUnsafe` | `grep -rn "RawUnsafe" src` vacío |
| 15 | Google y Nominatim con tiempo límite y 503 `SERVICIO_NO_DISPONIBLE` (R16) | e2e de las SPEC 05, 09 y 18 (`tiempos-limite`) |
| 16 | Errores `application/problem+json` sin pila | §5.4 error interno |
| 17 | `VerificadorGoogleFalso` imposible fuera de `NODE_ENV=test` | SPEC 05 e2e 13 |
| 18 | Swagger apagado en producción | `swagger.e2e-spec.ts` |
| 19 | Variables validadas con Zod; sin secretos en el repo ni en la imagen | Arrancar sin `PII_CLAVE_CIFRADO` falla; `docker history` y `docker run --rm <imagen> ls -a` sin `.env` ni `*.pem` |
| 20 | `pnpm audit --audit-level high` limpio; imagen `node:22-slim` con `USER node` | CI; `docker run --rm <imagen> whoami` = `node` |
| 21 | Rol de BD de la app sin `UPDATE`/`DELETE` en `eventos_seguridad`, `consentimientos`, `reclamaciones` y sin `DELETE` en `auditoria` | Integración de la SPEC 03 y §5.5 paso 6 |
| 22 | El backend no se expone a internet: solo lo alcanzan las webs (§12.2). `trustProxy` confía solo en esa red | Revisión del despliegue (P3) |

### 9.2 Webs

| # | Requisito | Evidencia |
|---|---|---|
| 23 | `src/proxy.ts` redirige a `/ingresar` sin cookie de sesión en rutas protegidas | §10.2 |
| 24 | CSP con nonce; `script-src` solo propio + `https://accounts.google.com/gsi/client` (cliente); `connect-src 'self'` (+ Google en el cliente); `frame-src` Google en el cliente; `img-src` con el origen de `ARCHIVOS_URL_PUBLICA` | Cabecera `Content-Security-Policy` revisada en DevTools; 0 violaciones en consola |
| 25 | Ningún `dangerouslySetInnerHTML` | `grep -rn "dangerouslySetInnerHTML" src` vacío en las dos webs |
| 26 | Sin secretos en `NEXT_PUBLIC_*` | `grep -rn "NEXT_PUBLIC_" .env.example` solo lista URLs, banderas y el client id de Google |
| 27 | Sesión solo en cookies; `localStorage` sin sesión, tokens ni PII | §10.2 |
| 28 | Zod en toda respuesta del backend (adaptadores `http/`) y en todo formulario | `pnpm test:contrato` y pruebas de los adaptadores |
| 29 | `TOKEN_VENCIDO` → un solo refresh compartido y un reintento; `NO_AUTENTICADO` → cierre de sesión (R4) | Pruebas del cliente HTTP (SPEC 19/20) y §10.2 "Sesión" |

### 9.3 Ley N.° 29733

| # | Requisito | Evidencia |
|---|---|---|
| 30 | Teléfono y número de documento cifrados con AES-256-GCM, con HMAC para búsquedas | §5.1 A4; `SELECT telefono_cifrado FROM clientes` no contiene dígitos en claro; igual con `reclamaciones` |
| 31 | Consentimiento previo, expreso e inmutable (versión, tipos, fecha, IP, agente) antes de tratar datos de salud | §5.1 A2–A5: sin consentimiento, `RequierePerfilCompleto` bloquea la app; `UPDATE consentimientos` como `ambrosia_app` falla |
| 32 | Datos de salud solo para el titular y el administrador | Filas 46–63 de §6 (403 a equipo) y 95–98 (403 a cocinero y repartidor) |
| 33 | Cada lectura de ficha de cliente se registra | §5.1 F7 (`FICHA_CLIENTE_CONSULTADA`) |
| 34 | Minimización: cocina sin teléfono ni precio; repartidor ve el teléfono solo mientras el pedido va en camino; ficha del admin sin teléfono | §5.1 C2, E1, E5 |
| 35 | Sin PII en logs ni en el outbox | §5.4 |
| 36 | Supresión por anonimización lógica | `DELETE /me` (SPEC 09 §5.1) con sus manejadores (10, 11, 13); e2e de la SPEC 05 (cuenta anonimizada) y SPEC 16 (no aparece en la lista) |
| 37 | Política de privacidad, términos y Libro de Reclamaciones publicados y accesibles sin sesión | §10.2 rutas `(legal)` y §5.5 |
| 38 | Revisión legal de los textos, inscripción del banco de datos ante la Autoridad Nacional de Protección de Datos Personales y canal para derechos ARCO | Pendiente del dueño (P5) |

## 10 · Uso en las webs

### 10.1 Pruebas de contrato (`pnpm test:contrato`)

Las crean las SPEC 19 y 20. Esta spec fija qué deben cubrir para cerrar la columna "Contrato" de §6.

**Cómo funcionan**

- `vitest.contrato.config.ts`: `environment: "node"`, `include: ["src/api/tests/contrato/**/*.contrato-backend.test.ts"]`, `fileParallelism: false`, `globalSetup: "src/api/tests/contrato/preparar.ts"`.
- `preparar.ts` inicia sesión una vez por rol (cliente: `demo-carlos` y `demo-contrato`; admin: Ana, Luis y Pedro), guarda cookies y `csrf_token`, y los comparte con `provide`/`inject`. Así no se pasa el throttle de 5/min.
- Cada petición va a `${URL_BACKEND_CONTRATO}/api/v1` con `Origin` de la web (`http://localhost:3004` o `http://127.0.0.1:3005`), las cookies y `X-CSRF-Token`.
- Cada respuesta 2xx se valida con el esquema Zod de `src/api/*.contrato.ts` y luego pasa por el mismo mapeador que usa el adaptador `http/` del módulo. Un campo de más, de menos o con otro tipo rompe la prueba.
- Cada archivo prueba además un error: la respuesta se convierte en `ErrorApi` y se comprueban `estado`, `codigo` y, si hay, `campos`.
- El backend corre con la semilla limpia y `NODE_ENV=test` (modo `--contrato`). Las pruebas que crean datos usan recursos nuevos; la base se reinicia en la siguiente corrida.

**Cliente (`ambrosia-frontend/src/api/tests/contrato/`)**

| Archivo | Endpoints (filas de §6) | Comprobaciones con la semilla |
|---|---|---|
| `sesion` | 5, 10, 11, 12 | Carlos → `SesionDto`; refresh 204; `DELETE` 204; `"token-falso"` → `CREDENCIALES_INVALIDAS` |
| `perfil` | 46–52 | Alergias de Carlos `["Lechuga"]`; agregar y quitar `Maní`; teléfono inválido → 422 `campos.telefono` |
| `medidas` | 56, 57 | `GET` de Carlos `peso_kg 85`; `demo-contrato` sin medidas → 404 |
| `plan-calorico` | 58 | `caloriasObjetivoKcal 1789` |
| `control-diario` | 59, 60 | 17 ejercicios; día sin control → 404 |
| `asistente` | 61–63 | `init` `PLAN_CALORICO` de `demo-contrato` pasa `esquemaMensajeResponseDto`; `close` 204 |
| `menu` | 2, 64–66 | 11 ítems; `fotoUrl` `null` o descargable; porción de Carlos 4180 |
| `pedido` | 27, 53–55 | `ConfigEntregaDto`; dirección; `/geo/direccion` acepta 200 con su esquema o 503 `SERVICIO_NO_DISPONIBLE` (Nominatim real) |
| `pago` | 29 | 3 métodos con `{ id, nombre }` y sus datos |
| `pedidos` | 67–70 | `AM-1024` activo de Carlos; mes con 6 pedidos; segundo pedido de Carlos → 409 `PEDIDO_YA_EXISTE`; `demo-contrato` crea uno → 201 `PedidoDto` |
| `notificaciones` | 71, 72 | Lista y marcar leída |
| `reclamaciones` | 28, 99 | `ProveedorDto`; hoja válida → `ConstanciaReclamacionDto` con `RC-AAAA-NNNNNN` |
| `metricas` | 3 | Cuerpo de `beacon-metrics-reporter` como `text/plain;charset=UTF-8` → 204 |

**Admin (`ambrosia-admin/src/api/tests/contrato/`)**

| Archivo | Endpoints (filas de §6) | Comprobaciones con la semilla |
|---|---|---|
| `sesion` | 5–8 | Ana → `SesionDto` `iniciales "AC"`; contraseña mala → `CREDENCIALES_INVALIDAS` |
| `cuenta` | 9 | Contraseña actual mala → 422 `campos.contrasenaActual` |
| `usuarios` | 13–16 | 5 usuarios; crear uno nuevo → 201 |
| `configuracion` | 18–26 | `ConfiguracionDto` ampliado (zona con distrito, provincia y caja; método con tipo y datos); feriados 2026 |
| `platos` | 30–41 | 13 platos; `siguiente-codigo` `PLA014`; subir foto PNG → `fotoEstado "procesando"` |
| `menu-del-dia` | 42–45 | 4 secciones |
| `pagos-admin` | 2, 73–77 | 3 pendientes; captura con URL firmada descargable; confirmar → 200 |
| `pedidos-admin` | 78–81 | Contadores por estado `total 15`; transición inválida → 409 `TRANSICION_INVALIDA` |
| `cocina` | 82–85 | Con la sesión de Luis; etiqueta |
| `produccion` | 86 | Producción del día |
| `entregas` | 17, 87–92 | Asignar con Ana; mis entregas con Pedro y `telefono` `+51…` |
| `dashboard` | 93, 94 | `ResumenDiaDto.contadores`; contadores por rol |
| `clientes` | 95–98 | Carlos en la lista; ficha; historial; comentarios |
| `metricas` | 3 | Igual que en el cliente, con `Origin` del admin |

### 10.2 Recorrido manual de las dos webs

Se hace con `pnpm e2e:sistema` arriba, en Chrome (y una pasada rápida en Firefox), con DevTools abierto. El resultado se anota en `ambrosia-backend/RECORRIDO_MANUAL.md` (pantalla, ancho, OK o problema con captura). Cada problema se corrige en su spec y se vuelve a pasar esa pantalla.

**Comprobaciones comunes a todas las pantallas**

1. Anchos 375, 768, 1280 y 1536 px (modo dispositivo de DevTools). Sin scroll horizontal, sin textos cortados, navegación correcta (barra inferior en 375, barra superior con ☰ en 768, menú fijo en 1280 y 1536).
2. Consola sin errores ni avisos, incluidas violaciones de CSP y errores de hidratación.
3. Red: todas las llamadas a datos van a `/api/v1/...` del mismo origen de la web. Ninguna llamada a `localhost:4000`. Ninguna respuesta 5xx. Sondeos solo donde corresponde (15 s).
4. Application → Cookies: `__Host-at` y `__Host-rt` con `HttpOnly` ✓, `Secure` ✓, `SameSite=Strict`, `Path=/`, sin `Domain`; `csrf_token` sin `HttpOnly`. En la web cliente no aparecen las cookies del admin, ni al revés.
5. Application → Local Storage y Session Storage: solo claves visuales (tema, sección abierta, preferencias de vista) que declaren las SPEC 19 y 20. Ninguna clave de sesión (`ambrosia:sesion:*`), tokens, perfil, teléfono, dirección, medidas ni notas.
6. Teclado: "Saltar al contenido", foco visible y orden lógico.

**Web cliente (`http://localhost:3004`)**

| Pantalla | Qué verificar |
|---|---|
| `/` | Sin sesión → `/ingresar`; con sesión → la pantalla que decide `RedireccionInicial` |
| `/ingresar` | Botón de Google (GIS) sin errores de CSP; cancelar el popup muestra un mensaje y no entra en bucle; al ingresar aparecen las tres cookies; enlaces de `PieLegal` |
| Completa tu perfil | Aparece con el cliente nuevo; teléfono `^9\d{8}$` con su mensaje; 4 casillas obligatorias; al guardar no vuelve a aparecer, ni al recargar |
| `/asistente` · plan | Flujo completo; campo numérico y opciones según `entrada`; texto progresivo; al terminar, botón a Mi plan; recargar a mitad del flujo retoma el estado del servidor |
| `/mi-plan` | Números iguales a `GET /me/plan-calorico` (pestaña Red) |
| `/control-diario` | Flujo de control; el resumen del día de la estructura se actualiza sin recargar |
| `/menu-del-dia` | Bloqueado sin control; con control, platos con foto (la que subió el admin) o icono de categoría; sin alérgenos ni ingredientes; "Pedir" |
| `/plato/[id]` | "Tu porción" con gramos y precio iguales a `POST .../porcion`; cambiar carbohidrato, bebida o ensalada recalcula |
| `/direccion` | Mapa; tocar un punto rellena la dirección (`/geo/direccion`); punto fuera de Chiclayo muestra el mensaje de zona; guardar |
| `/mi-pedido` | Franjas (y "Inmediata" si el admin la activa); costo de delivery; aviso de alergias para cocina; recojo muestra el local |
| `/pago` | Métodos con sus datos (billetera: número y titular; transferencia: banco, cuenta, CCI, razón social); un `.exe` renombrado da el mensaje de archivo inválido; doble clic en confirmar crea un solo pedido; al confirmar va al seguimiento |
| `/seguimiento` | Sondeo cada 15 s; cada cambio hecho en el admin aparece en ≤ 15 s; pago rechazado muestra el motivo y permite reenviar la captura; "Pedido entregado" una sola vez |
| `/mis-pedidos` | El mes actual incluye el pedido de hoy; cambiar de mes |
| `/perfil` | Datos iniciales y teléfono editables; alergias y no me gusta con actualización optimista; consentimiento visible |
| Notificaciones (botón de la barra) | Contador de no leídas; abrir y marcar como leída; textos de §5.1 F1 |
| `/ayuda` | Contacto desde `/config/proveedor` |
| `/terminos`, `/privacidad` | Abren sin sesión |
| `/libro-de-reclamaciones` | Sin sesión: errores con resumen; enviar con un adjunto → constancia `RC-AAAA-NNNNNN` imprimible; el correo aparece en Mailpit (`http://localhost:8025`) |
| `/sistema-diseno` | 404 (build de producción) |
| Sesión | Borrar `__Host-at` en DevTools → la siguiente acción hace un solo `POST /api/v1/auth/refresh` y sigue; borrar también `__Host-rt` → vuelve a `/ingresar`; "Cerrar sesión" borra las cookies |

**Web admin (`http://127.0.0.1:3005`)**

| Pantalla | Rol | Qué verificar |
|---|---|---|
| `/ingresar` | todos | Correo y contraseña; 5 fallos → mensaje de bloqueo con la hora; al ingresar, las tres cookies |
| `/dashboard` | adm | Resumen y contadores del día coherentes con `/pedidos` |
| `/pagos` | adm | Pendientes; ver captura (la URL firmada abierta en otra pestaña después de 5 min da 404); confirmar; rechazar con motivo; el contador del menú baja |
| `/pedidos` | adm | Filtros por estado, búsqueda por `AM-`, detalle con historial, cambio de estado de un recojo |
| `/cocina` | adm, coc | Empezar y listo; etiqueta imprimible; sin precio ni teléfono; alergias y nota visibles |
| `/produccion` | adm, coc | Gramos y unidades por ítem del día |
| `/asignar-entregas` | adm | Listos; asignar repartidor; entrega directa |
| `/pedidos-asignados` | adm | Filtro por repartidor con sus conteos |
| `/mis-entregas` | rep | Teléfono `+51…` con enlace `tel:`; marcar entregado; el pedido desaparece |
| `/platos` | adm | Crear con foto (procesando → lista); editar macros por 100 y `porcionFija`; borrar un plato del menú de hoy da el mensaje de conflicto; sin ingredientes ni alérgenos |
| `/menu-del-dia` | adm | Agregar, quitar, activar y desactivar; el cambio se ve en el menú del cliente al recargar |
| `/clientes`, `/clientes/[id]` | adm | Lista paginada y búsqueda; ficha con medidas y plan; historial; comentarios = notas de pedidos |
| `/usuarios` | adm | Crear; cambiar rol; desactivar (el afectado, en otra ventana, pierde la sesión en ≤ 30 s) |
| `/configuracion` | adm | Horario, franjas, "Inmediata", zonas con distrito, provincia y caja, puntos con lat/lng, métodos con tipo y datos, proveedor, feriados; cada cambio se ve en la web cliente |
| `/mi-perfil` | todos | Cambiar contraseña; otra sesión del mismo usuario se cierra |
| `/suscripciones` | adm | Fuera de alcance: se comporta como define la SPEC 20 y no llama a `/api/v1` |
| `/sistema-diseno` | — | 404 |
| Roles | coc, rep | Solo ven su menú; abrir `/pagos` por URL muestra "sin permiso" y la API responde 403 |

## 11 · Comandos de verificación de los 3 repos

Se corren en este orden, en una máquina limpia (`git clean -xdf` previo opcional), con Docker arriba.

**`ambrosia-backend`**

```bash
pnpm install --frozen-lockfile
pnpm audit --audit-level high
pnpm verificar
pnpm test:integracion
pnpm test:e2e
pnpm build
docker build -t ambrosia-backend:local .
grep -rn "TODO" src test scripts
```

`pnpm test:e2e` incluye `test/e2e/sistema/`. El último `grep` debe salir vacío.

**`ambrosia-frontend` y `ambrosia-admin`** (en cada uno)

```bash
pnpm install --frozen-lockfile
pnpm verificar
pnpm build
grep -rn "TODO" src
grep -rn "@/mock-server" src
grep -rn "dangerouslySetInnerHTML" src
test ! -d src/mock-server
```

Los tres `grep` deben salir vacíos y `test` con código 0.

**Contrato e integración de punta a punta** (desde `ambrosia-backend`)

```bash
pnpm e2e:sistema --contrato
```

Corre `pnpm test:contrato` en las dos webs contra el backend con la semilla (§4.5 paso 12) y sale con 0 solo si las dos pasan.

**Recorrido manual** (desde `ambrosia-backend`)

```bash
pnpm e2e:sistema
```

## 12 · Criterios de aceptación (definición de terminado del proyecto)

### 12.1 Terminado

1. `ls ambrosia-admin/specs-backend` muestra solo `spec-01` … `spec-21`.
2. Los comandos de §11 salen en verde en los tres repos, en CI y en una máquina limpia.
3. `matriz-acceso.e2e-spec.ts` pasa y `MATRIZ` coincide con las rutas registradas (103 endpoints). Cada fila de §6 tiene su archivo e2e en verde y su prueba de contrato (salvo las marcadas `—`).
4. Los seis recorridos de §5 pasan, con los números exactos de cada tabla.
5. `grep -rn "TODO" src` da 0 resultados en `ambrosia-frontend` y en `ambrosia-admin` (y en el backend). Los 47 + 106 `// TODO:` originales quedaron resueltos en las SPEC 19 y 20.
6. `src/mock-server` no existe en ninguna web y nada importa `@/mock-server`.
7. Swagger completo: `swagger.e2e-spec.ts` en verde (todas las operaciones con resumen, esquemas y errores) y `/api/docs` da 404 en producción.
8. `pnpm e2e:sistema --contrato` sale con 0.
9. `RECORRIDO_MANUAL.md` tiene todas las pantallas de §10.2 en los cuatro anchos marcadas OK.
10. La lista de §9 tiene evidencia en cada línea, salvo la 38 (pendiente del dueño).
11. `PERF_BASELINE.md` tiene la columna "Cierre (SPEC 21)" y cumple §8.
12. `CLAUDE.md` actualizado en los tres repos:
    - `ambrosia-backend/CLAUDE.md`: estado con las SPEC 01–21 implementadas y el comando `pnpm e2e:sistema`.
    - `ambrosia-frontend/CLAUDE.md` y `ambrosia-admin/CLAUDE.md`: "Backend real implementado" con la fecha, `NEXT_PUBLIC_USAR_MOCKS`/`URL_BACKEND` y `pnpm test:contrato`; se quitan las menciones a `specs-backend/frontend/` y `specs-backend/admin/` (ya no existen) y a las notas de prueba del servidor mock; la hoja de ruta de cada `CEREBRO.md` §11 apunta a `specs-backend/spec-19` y `spec-20`.
13. Pendientes P1–P6 entregados al dueño (§12.3).

### 12.2 Preparar producción

**Topología**

- Un proxy inverso con HTTPS (Caddy, Nginx o el de la plataforma; P3) publica solo las dos webs. Cada web sirve `/api/v1/*` por `rewrites` hacia el backend en la red privada (R1). El backend y Postgres no tienen puerto público.
- Mismo origen: `https://app.<dominio>` (cliente) y `https://admin.<dominio>` (admin). Las cookies `__Host-` exigen HTTPS, sin `Domain`.
- El proxy envía `X-Forwarded-For`; Next lo reenvía y el backend lo lee con `trustProxy` limitado a la red privada. Se comprueba en el entorno de prueba que el throttle ve la IP real (log de `request.ip`).
- HSTS (`max-age=31536000; includeSubDomains`) en el proxy.

Ejemplo de Caddyfile:

```
app.ambrosia.pe {
	reverse_proxy web-cliente:3004
}

admin.ambrosia.pe {
	reverse_proxy web-admin:3005
}
```

**Roles de base de datos**: se corre `scripts/crear-roles.sql` de la SPEC 03 §5.1 antes de la primera migración. Las migraciones corren con `ambrosia_owner` (`DATABASE_URL` con la URL de ese rol, solo en el paso de migración, §12.2) y la app con `ambrosia_app`.

**Variables del backend** (inyectadas por la plataforma; nunca en la imagen)

| Variable | Producción |
|---|---|
| `NODE_ENV` | `production` |
| `PUERTO` | `4000` |
| `URL_API` | `https://app.ambrosia.pe` |
| `CORS_ORIGENES` | `https://app.ambrosia.pe,https://admin.ambrosia.pe` |
| `DATABASE_URL` | Rol `ambrosia_app`, `connection_limit=10` (con pooler, además `pgbouncer=true`) |
| `DB_TIEMPO_LIMITE_MS` | `5000` |
| `JWT_EMISOR`, `JWT_AUDIENCIA` | `ambrosia-api`, `ambrosia-web` |
| `JWT_CLAVE_PRIVADA`, `JWT_CLAVE_PUBLICA` | Par Ed25519 nuevo, solo de producción |
| `JWT_ACCESO_SEGUNDOS`, `REFRESH_CLIENTE_DIAS`, `REFRESH_EQUIPO_HORAS` | `900`, `30`, `12` |
| `COOKIE_SECRETO` | 32 bytes aleatorios (R17) |
| `GOOGLE_CLIENT_ID` | Cliente OAuth de producción con origen `https://app.ambrosia.pe` |
| `PII_CLAVE_CIFRADO`, `PII_CLAVE_HASH` | 32 bytes en base64 cada una, distintas, con copia segura fuera del servidor (perderlas = perder teléfonos y documentos) |
| `CORREO_*` | Proveedor real (P2) |
| `ARCHIVOS_DRIVER` y `ARCHIVOS_*` / `SERVIDOR_IMAGENES_*` | Mientras P1 no se resuelva: `local` con volumen persistente y `ARCHIVOS_URL_PUBLICA=https://app.ambrosia.pe/api/v1/archivos`; las dos webs muestran fotos y capturas por la ruta relativa `/api/v1/archivos/…` del mismo origen, así que `img-src 'self'` basta (SPEC 20 D1) |
| `GEOCODIFICACION_URL`, `GEOCODIFICACION_AGENTE` | Nominatim con un agente que identifique al servicio |
| `OTEL_EXPORTER_OTLP_ENDPOINT`, `LOG_NIVEL` | Según P3; `info` |
| `THROTTLE_TTL_SEGUNDOS`, `THROTTLE_LIMITE` | `60`, `100` |

**Variables de las webs**: `URL_BACKEND` (URL privada del backend, presente en el build), `NEXT_PUBLIC_URL_API=/api/v1`, `NEXT_PUBLIC_URL_METRICAS=/api/v1/metricas-web`, `NEXT_PUBLIC_USAR_MOCKS=false` (si la bandera sigue existiendo tras las SPEC 19/20), `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (cliente) y las de rendimiento de la SPEC 20 de la web (`URL_CDN`, `NEXT_PUBLIC_URL_FOTOS`).

**Puesta en marcha**, en este orden:

1. Crear los roles con `scripts/crear-roles.sql` (SPEC 03 §5.1).
2. Migrar con el rol dueño: `DATABASE_URL=<url de ambrosia_owner> pnpm db:desplegar`, desde CI o desde el stage `build` de la imagen (la imagen final no trae pnpm ni la CLI de Prisma).
3. Catálogos: `DATABASE_URL=<url de ambrosia_owner> pnpm db:semilla --solo-catalogos` (factores, ejercicios, categorías base, feriados y configuración inicial). Nunca `pnpm db:semilla` sin la opción.
4. Primer administrador: `pnpm admin:crear --correo <correo> --nombre <nombre>` (pide la contraseña por consola).
5. Arrancar backend y webs; comprobar `https://app.ambrosia.pe/api/v1/salud` = 200 a través del `rewrite`.
6. Desde el admin: cargar datos reales (P4): proveedor y RUC, zonas, puntos de recojo, métodos de pago, franjas, horario, platos con foto y menú del día.
7. Repetir en producción una versión corta de §10.2 (ingresar, perfil, un pedido de prueba, confirmarlo, entregarlo, Libro de Reclamaciones) y borrar el pedido de prueba por anonimización.
8. Activar las copias de seguridad, las alertas y la primera prueba de restauración de abajo antes de abrir al público.

**Despliegue de cada versión** (independiente de la plataforma, P3)

1. CI construye la imagen del backend con la etiqueta del commit y corre `pnpm verificar` y la prueba de sistema (§4).
2. Migración: se corre `pnpm db:desplegar` con el rol dueño **antes** de mover el tráfico. Las migraciones posteriores a v1 siguen expandir → migrar → contraer (SPEC 03 §14), así que la versión anterior sigue funcionando con el esquema nuevo.
3. Rodante: v1 corre con **2 instancias** detrás del proxy. Se puede porque el throttle (`limites_frecuencia`), la caché (invalidación por outbox) y la cola (pg-boss) viven en Postgres. Se reemplaza una instancia, se espera `GET /api/v1/salud` = 200 en la nueva y se reemplaza la otra.
4. Vuelta atrás: se vuelve a la imagen anterior sin tocar la base. Como la migración solo expandió, la imagen anterior funciona. El paso "contraer" va en una versión posterior, cuando ya no se va a volver atrás.
5. Cada instancia se suscribe a su cola `instancia-<id>` para invalidar su caché (SPEC 02 §6.3). Las colas de instancias que ya no existen las borra `limpieza.diaria` cuando su última señal tiene más de 24 h (pg-boss `deleteQueue`).

**Copias de seguridad y restauración** (cierra P6 con estos mínimos; la plataforma concreta sigue en P3)

| Qué | Cómo | Objetivo |
|---|---|---|
| Base completa | `pg_dump --format=custom` diario a las 03:00 de Lima, cifrado, en un almacenamiento fuera del servidor de la base | RPO 24 h |
| Cambios del día | WAL continuo (PITR) si la plataforma lo ofrece. Si no lo ofrece, se acepta RPO 24 h | RPO 5 min con PITR |
| Retención | 7 diarias, 4 semanales y 12 mensuales | — |
| Archivos (`ARCHIVOS_DRIVER=local`) | Copia diaria del volumen con la misma retención | RPO 24 h |
| Claves `PII_CLAVE_*`, `JWT_*` y `COOKIE_SECRETO` | En el gestor de secretos de la plataforma, con una copia fuera de ella. Sin ellas una copia de la base no sirve | — |
| Prueba de restauración | Mensual: restaurar la última copia en una base vacía, correr `pnpm prisma migrate status` y la prueba de humo (`/salud`, ingreso del administrador, `GET /admin/pedidos`) | RTO 4 h |

**Alertas mínimas** (con las métricas de OTEL y los logs de Pino, SPEC 02 y 18)

| Alerta | Condición |
|---|---|
| Errores | Más del 2 % de respuestas 5xx durante 5 min |
| Latencia | p95 > 1 s durante 10 min (presupuesto de la SPEC 18) |
| Cola | `correo.enviar.fallidos` > 0, o trabajos de pg-boss pendientes por más de 15 min |
| Outbox | Filas de `eventos_outbox` sin `procesado_en` por más de 5 min |
| Base | Disco > 80 %, conexiones > 80 % de `max_connections` o copia diaria fallida |
| Salud | `GET /api/v1/salud` ≠ 200 durante 2 min |

**Retención de datos** (Ley N.° 29733; los plazos de las hojas de reclamación los confirma P5)

| Datos | Plazo | Quién borra |
|---|---|---|
| `eventos_outbox` procesados y `eventos_procesados` | 30 días | `limpieza.diaria` |
| `limites_frecuencia` | Al vencer `vence_en` | `limpieza.diaria` |
| `sesiones` revocadas o vencidas | 7 días (SPEC 04 §7.6) | `limpieza.diaria` |
| `metricas_web` | 90 días (SPEC 18) | `limpieza.diaria` |
| `eventos_seguridad` y `auditoria` | 2 años | El DBA, con el rol propietario (la app no puede borrar) |
| Datos del cliente | Hasta que pide la supresión (`DELETE /me`, SPEC 09 §5.1) | La supresión |
| Hojas de reclamación | 2 años como mínimo (supuesto, P5) | El DBA, con el rol propietario |

### 12.3 Pendientes para el dueño

| # | Tema | Hoy | Qué decide el dueño |
|---|---|---|---|
| P1 | Servidor de imágenes real | `ARCHIVOS_DRIVER=local` con volumen | Proveedor y credenciales (`SERVIDOR_IMAGENES_*`) |
| P2 | Proveedor de correo real | SMTP con Mailpit en desarrollo | Proveedor SMTP, remitente y dominio verificado (SPF, DKIM) |
| P3 | Plataforma de despliegue, proxy, TLS e instancias | Dockerfile, CI, despliegue rodante con 2 instancias, vuelta atrás y alertas definidos en §12.2 | Dónde se aloja, dominio, certificados y destino de las trazas OTEL |
| P4 | Datos reales | Semilla demo | RUC, local, zonas, cuentas de pago, teléfono y precios reales de los platos (R13, SPEC 12 P-12.1) |
| P5 | Revisión legal | Borradores en `ambrosia-frontend/legal/` | Revisión por abogado de términos, privacidad y Libro de Reclamaciones; inscripción del banco de datos personales; canal ARCO |
| P6 | Copias de seguridad y RPO/RTO | Mínimos definidos en §12.2 (diaria, PITR si hay, RPO 24 h / RTO 4 h, prueba mensual) | Confirmar el almacenamiento externo y si la plataforma da PITR |

Otras decisiones abiertas en las specs, para la misma reunión: peso ajustado (SPEC 10 P-10.1), límites de gramos (SPEC 12 P-12.2), motivo de rechazo obligatorio (SPEC 14), retroceder estados (SPEC 15), teléfono en la ficha del admin y edad exacta (SPEC 16), `nonce` de Google (SPEC 05).

## 13 · Supuestos y pendientes

- **Nombres de las SPEC 19 y 20**: esta spec asume `URL_BACKEND`, `NEXT_PUBLIC_URL_API=/api/v1`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, el script `test:contrato`, la carpeta `src/api/tests/contrato/` y el sufijo `.contrato-backend.test.ts`. Si esas specs fijan otros nombres, mandan ellas y se ajustan §4.4, §6 (columna Contrato), §10.1 y §11.
- **Archivos e2e**: las claves de §7.1 fijan los nombres que las SPEC 02 y 07–15 no dieron. Si ya se crearon con otro nombre, se renombran.
- **Modo `--contrato` con `NODE_ENV=test`**: es la única forma de ingresar como cliente sin Google real sin tocar código de producción (SPEC 05 §7.2). El backend en ese modo solo escucha en `localhost` y nunca se despliega así.
- **Puerto de la web cliente**: se mantiene el `next dev -p 3004` actual de `ambrosia-frontend`; el admin usa `127.0.0.1:3005`.
- **`Origin` y `X-Forwarded-For` a través de los `rewrites`**: se asume que Next los reenvía al backend. `e2e:sistema` lo comprueba de hecho (una mutación desde el navegador pasa la revisión de `Origin`); si no fuera así, la SPEC 19/20 debe reenviarlos en `proxy.ts`.
- **Caché de configuración en §5.3**: el cambio por SQL directo se acompaña de `cache.invalidar("configuracion:")`, porque `ignorar_horario` no se edita desde el admin.
- **`localStorage`**: la web cliente guarda hoy el borrador del pedido (`ambrosia:pedido:v2`). Si la SPEC 19 lo conserva, debe quedar sin texto libre (la nota de cocina con datos de salud) o pasar a `sessionStorage`; esta spec lo revisa en §10.2 punto 5.
- **Plazo de la reclamación**: `2026-12-22` se calculó con los feriados de la semilla (8 y 9 de diciembre). Si la semilla de feriados cambia, se recalcula.
- **Contadores de §5.1**: parten de la semilla (3 pagos por confirmar, 2 por preparar, 2 listos). Si la semilla cambia, se actualizan.
