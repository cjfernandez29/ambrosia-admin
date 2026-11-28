# SPEC 18 · Rendimiento y observabilidad

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01–17 · Cerebro: §8 (guía de 31 mejoras), §13 (P3 despliegue) · Guía: "31 mejoras reales para acelerar tu app" (edición 2026)

## 1 · Objetivo

Aplicar al backend y a la base de datos el método de la guía: **Medir → Diagnosticar → Cambiar**, y dejar la prueba escrita.

1. **Medir**: semilla de volumen reproducible, planes `EXPLAIN (ANALYZE, BUFFERS)` de cada consulta crítica, prueba de carga con escenarios reales de las dos webs, trazas y métricas de usuarios reales. Todo queda en `PERF_BASELINE.md`.
2. **Diagnosticar**: clasificar los 31 puntos de la guía para el backend y la base (aplica y dónde, no aplica y por qué, o lo resuelven las webs).
3. **Cambiar**: solo lo que la medición justifique, un cambio por commit, con el antes y el después.

Al terminar, existe evidencia de que las lecturas cumplen p95 < 200 ms, `POST /pedidos` p95 < 500 ms, cero 5xx bajo la carga esperada, ninguna lista hace N+1 y cada consulta crítica usa su índice en < 50 ms.

## 2 · Alcance

**Entra**
- `pnpm db:semilla:volumen` (5 000 clientes, 100 000 pedidos, 90 días).
- `pnpm perf:explicar` (planes de las consultas críticas con `auto_explain`).
- `pnpm perf:preparar` y la prueba de carga con k6 (`perf/k6/carga.js`).
- Contador de consultas por petición (`X-Consultas-Bd`) solo en pruebas y perfiles de medición.
- Pruebas e2e de compresión, caché, invalidación, tiempos límite y N+1.
- Jaeger en `docker compose --profile trazas` y la revisión de trazas.
- Revisión de las métricas web p75 con `GET /admin/metricas-web/resumen`.
- Revisión del pool y de la región.
- `PERF_BASELINE.md` en la raíz de `ambrosia-backend`.
- Ajustes medidos que salgan del diagnóstico (§5.9).

**No entra**
- Rendimiento del frontend: ya lo hicieron las webs (la SPEC 20 · Rendimiento de `ambrosia-frontend` y la SPEC 25 · Rendimiento de `ambrosia-admin`, numeradas en cada repositorio de la web; no son las SPEC 20 y 25 de esta serie). Aquí solo se anota su estado en la tabla de los 31 puntos.
- Redis, réplicas de lectura, vistas materializadas, WebSocket o microservicios (ver §8.3).
- Pruebas contra producción o con datos reales (la guía lo prohíbe).

## 3 · Modelo de datos

No hay tablas nuevas. Esta spec **solo** agrega o cambia índices si un `EXPLAIN` lo justifica; cada cambio va en su migración (`00NN_perf_<nombre>`) y se anota en la SPEC 03 §6 (índice) y §14 (migración) con la consulta que lo usa y el antes y el después.

Volumen de la semilla (`prisma/seed/volumen.ts`):

| Tabla | Filas | Cómo |
|---|---|---|
| `usuarios_equipo` | 21 | 1 administrador, 4 cocineros, 16 repartidores (`perf-<rol>-<n>@ambrosia.test`) |
| `clientes` | 5 000 | `creado_en` repartido en los últimos 180 días; 95 % con perfil completo; 1 % anonimizados |
| `consentimientos` | 4 750 | Uno por cliente con perfil completo |
| `direcciones_entrega` | 4 000 | Zona `chiclayo` |
| `registros_nutricionales` | 9 000 | 1 a 3 por cliente con perfil completo (el 5 % restante queda sin plan) |
| `objetivos_nutricionales` | 9 000 | Uno por registro |
| `planes_caloricos` | 4 500 | Uno por cliente con registro |
| `controles_diarios` | 120 000 | ≈ 30 % de los clientes con plan, cada día de los 90 |
| `controles_ejercicios` | 120 000 | Uno por control |
| `pedidos` | 100 000 | ≈ 1 111 por día durante 90 días, el último es hoy |
| `pedidos_componentes` | 400 000 | 4 por pedido |
| `pedidos_historial_estados` | ≈ 380 000 | Según el estado final |
| `comprobantes_pago` | 100 000 | Todos apuntan al mismo `archivo` de demo (no se generan 100 000 imágenes) |
| `notificaciones` | 300 000 | 3 por pedido; 10 % no leídas |
| `eventos_outbox` | 200 000 | Procesados, más 50 sin procesar |
| `metricas_web` | 50 000 | 7 días, las dos webs |

Distribución de los pedidos de hoy (≈ 1 111), para que cocina, pagos y entregas tengan tamaño real: 15 % pago por confirmar, 2 % rechazado, 20 % por preparar, 20 % en cocina, 10 % listos, 15 % en camino (repartidos entre los 16 repartidores), 18 % entregados. Los días anteriores están todos entregados (98 %) o con pago rechazado (2 %).

## 4 · Dominio

No hay dominio de negocio. Las reglas de medición son constantes puras en `perf/umbrales.ts` (fuera de `src/`, no se despliega):

```ts
export const UMBRALES = {
  lecturaP95Ms: 200,
  crearPedidoP95Ms: 500,
  errores5xx: 0,
  consultaMs: 50,
  filasTablaGrande: 10_000,
  webVitalsP75: { LCP: 2500, INP: 200, CLS: 0.1, FCP: 1800, TTFB: 800 },
  muestrasMinimasWebVitals: 30,
  latenciaBdP50Ms: 2,
} as const;
```

Criterios derivados:

| Regla | Detalle |
|---|---|
| Consulta crítica aceptada | `Execution Time < 50 ms` **y** ningún `Seq Scan` sobre una tabla con más de 10 000 filas. En tablas pequeñas (catálogos, configuración, menú) el `Seq Scan` es correcto (guía #17, "cuándo no aplica") |
| Lista sin N+1 | `X-Consultas-Bd` igual con `tamano=1` y con `tamano=50` |
| Caché efectiva | La segunda lectura igual tiene `X-Consultas-Bd: 0` |
| Web Vitals | p75 por `app` + `ruta` + `nombre` con al menos 30 muestras |

## 5 · Casos de uso (procedimientos de medición)

| # | Procedimiento | Entrada | Pasos | Salida | Falla si |
|---|---|---|---|---|---|
| 5.1 | Semilla de volumen | BD local vacía | §5.1 | Tablas con el volumen de §3 + `ANALYZE` | `NODE_ENV=production` o host de `DATABASE_URL` distinto de `localhost`/`127.0.0.1`/`postgres` |
| 5.2 | Planes de consultas | App con semilla de volumen | §5.2 | `perf/explain/<consulta>.json` + tabla en `PERF_BASELINE.md` | Alguna consulta incumple §4 |
| 5.3 | Prueba de carga | App + fixtures | §5.3 | Resumen k6 en `perf/resultados/<fecha>.json` | Umbral de §5.3 incumplido |
| 5.4 | N+1 | e2e | §5.4 | Pruebas en verde | Conteo crece con `tamano` |
| 5.5 | Compresión | e2e | §5.5 | Pruebas en verde | Falta `Content-Encoding` |
| 5.6 | Caché e invalidación | e2e e integración | §5.6 | Pruebas en verde | Segunda lectura toca la base o el cambio no se ve |
| 5.7 | Tiempos límite | e2e con dobles lentos | §5.7 | Pruebas en verde | La petición cuelga |
| 5.8 | Trazas | Jaeger | §5.8 | Capturas en `PERF_BASELINE.md` | Faltan tramos |
| 5.9 | Métricas web p75 | `metricas_web` | §5.9 | p75 en el informe | Menos de 30 muestras: se anota "sin datos suficientes", no se inventa |
| 5.10 | Pool y región | Entorno desplegado | §5.10 | p50 de latencia y conexiones | p50 > 2 ms o pool saturado |
| 5.11 | Cambiar | Diagnóstico aprobado por el dueño | Un cambio por commit, `pnpm verificar`, repetir 5.2–5.3 | Fila en "Mejoras aplicadas" del informe | Empeora: se revierte |

### 5.1 Semilla de volumen

- Script `prisma/seed/volumen.ts`, comando `pnpm db:semilla:volumen` (`tsx prisma/seed/volumen.ts`).
- Antes: `pnpm db:semilla --solo-catalogos` (factores, ejercicios, categorías, feriados, configuración) y la configuración de demo (zonas, franjas, métodos de pago, menú de hoy) con `ignorar_horario = true`.
- Generador pseudoaleatorio con semilla fija (`mulberry32(2026)`, función propia de 6 líneas en `prisma/seed/aleatorio.ts`), para que dos corridas den los mismos datos. Nunca `Math.random`.
- IDs UUID v7 con `uuid` y tiempo coherente con `creado_en` (`v7({ msecs })`), para que el orden físico se parezca al real.
- Inserción por lotes con `createMany` de 2 000 filas, dentro de transacciones de 10 000. Los pedidos usan `numero` = `1024 + i` y al final `setval('pedido_numero_seq', max(numero))`.
- Restricción única `(cliente_id, dia)`: el cliente `k` pide el día `d` si `(k * 7 + d) % 9 < 2` (≈ 2/9 de 5 000 ≈ 1 111 por día).
- Los macros, gramos y precios del pedido se copian de 4 combinaciones calculadas una vez con los servicios de la SPEC 12 (no se recalcula 100 000 veces).
- Al final: `ANALYZE` de todas las tablas y `VACUUM (ANALYZE) pedidos` (para que el mapa de visibilidad permita `Index Only Scan`).
- Tiempo esperado: < 3 minutos en un portátil. Se anota el real en el informe.
- Mensaje final: totales por tabla, para comparar con §3.

### 5.2 Planes con `auto_explain`

Se capturan los planes de las consultas **reales** que genera Prisma, sin copiarlas a mano:

1. Perfil `perf` en `docker-compose.yml`: un Postgres aparte con `auto_explain`.

   ```yaml
   services:
     postgres-perf:
       image: postgres:16-alpine
       profiles: ["perf"]
       environment:
         POSTGRES_USER: ambrosia
         POSTGRES_PASSWORD: ambrosia
         POSTGRES_DB: ambrosia_perf
       ports:
         - "5433:5432"
       command:
         - postgres
         - -c
         - shared_preload_libraries=auto_explain,pg_stat_statements
         - -c
         - auto_explain.log_min_duration=0
         - -c
         - auto_explain.log_analyze=on
         - -c
         - auto_explain.log_buffers=on
         - -c
         - auto_explain.log_format=json
         - -c
         - auto_explain.log_nested_statements=on
         - -c
         - pg_stat_statements.track=all
   ```

2. `.env.perf`: `DATABASE_URL=postgresql://ambrosia:ambrosia@localhost:5433/ambrosia_perf?schema=public&connection_limit=10`, `THROTTLE_LIMITE=1000000`, `PERF_CONTAR_CONSULTAS=true`, `LOG_NIVEL=warn`.
3. `pnpm perf:explicar` (`tsx scripts/perf/explicar.ts`):
   - Lee los tokens de `perf/fixtures/` (§5.3, paso 1).
   - Para cada consulta de la tabla de abajo: llama al endpoint una vez para calentar, anota la marca de tiempo, lo llama otra vez y lee las líneas nuevas de `docker compose logs --since <marca> --no-log-prefix postgres-perf`.
   - Toma cada plan JSON, lo guarda en `perf/explain/<nombre>.json` y comprueba §4: `Execution Time`, nodos `Seq Scan` y su tabla (`pg_class.reltuples` > 10 000).
   - Escribe la tabla resumen en la consola y termina con código 1 si alguna falla.
4. Para revisar a mano: `docker compose exec postgres-perf psql -U ambrosia -d ambrosia_perf` y `EXPLAIN (ANALYZE, BUFFERS) <consulta copiada del JSON>`.
5. `pg_stat_statements` sirve después de la carga (§5.3) para ver las 10 consultas con más tiempo total:

   ```sql
   SELECT calls, round(mean_exec_time::numeric, 2) AS media_ms, round(total_exec_time::numeric, 0) AS total_ms, left(query, 120) AS consulta
   FROM pg_stat_statements
   ORDER BY total_exec_time DESC
   LIMIT 10;
   ```

**Consultas críticas** (parámetros: hoy, el cliente con más pedidos, el repartidor con más pedidos hoy):

| Nombre | Endpoint (spec) | Forma | Índice esperado | Nodo esperado |
|---|---|---|---|---|
| `pagos-pendientes` | `GET /admin/pagos/pendientes?pagina=1&tamano=10` (14) | `estado='recibido' AND estado_pago='por_confirmar' ORDER BY creado_en LIMIT 10` + `count(*)` | `pedidos_pagos_pendientes_idx` (parcial) | `Index Scan` y `Index Only Scan` en el conteo |
| `cocina` | `GET /admin/cocina/pedidos` (15) | `dia=hoy AND estado_pago='confirmado' AND estado IN ('recibido','en_cocina')` + componentes | `pedidos (dia, estado, estado_pago)` y `pedidos_componentes (pedido_id, orden)` | `Index Scan` / `Bitmap Index Scan`; componentes por `Index Scan` (JOIN LATERAL de `relationJoins`) |
| `pedidos-admin` | `GET /admin/pedidos?dia=hoy&estado=en_cocina&pagina=1&tamano=10` y con `q=ram` (15) | `dia=hoy ORDER BY numero DESC` + filtro de etapa + `JOIN clientes` | `pedidos (dia, numero DESC)`, `clientes_pkey` | `Index Scan` |
| `produccion` | `GET /admin/produccion` (15) | Suma de `pedidos_componentes` de los pedidos confirmados de hoy agrupada por tipo y nombre | `pedidos (dia, estado, estado_pago)` + `pedidos_componentes (pedido_id, orden)` | `Index Scan` + `Nested Loop` o `Hash Join` sobre ≈ 4 400 filas |
| `dashboard` | `GET /admin/dashboard` (15) | `count`/`sum` por etapa con `dia=hoy` | `pedidos (dia, estado, estado_pago)` | `Index Scan` o `Index Only Scan` |
| `contadores` | `GET /admin/contadores` y `/admin/pedidos/contadores-por-estado` (15) | Igual que el dashboard, solo conteos | igual | igual |
| `mis-entregas` | `GET /admin/mis-entregas?pagina=1&tamano=10` (15) | `repartidor_id=$1 AND dia=hoy AND estado IN (...)` | `pedidos (repartidor_id, dia, estado)` | `Index Scan` |
| `asignados` | `GET /admin/entregas/asignados?pagina=1&tamano=10` (15) | `dia=hoy AND estado IN ('en_camino','entregado')` + resumen por repartidor | `pedidos (dia, estado, estado_pago)` | `Index Scan` |
| `pedido-activo` | `GET /me/pedidos/activo` (13) | `cliente_id=$1 AND dia=hoy` | `pedidos (cliente_id, dia)` único | `Index Scan` (la más frecuente: 6,7 por segundo con 100 clientes) |
| `pedidos-mes` | `GET /me/pedidos?mes=<mes actual>` (13) | `cliente_id=$1 AND dia BETWEEN $2 AND $3` | `pedidos (cliente_id, dia DESC)` | `Index Scan` |
| `notificaciones` | `GET /me/notificaciones` (13) | `cliente_id=$1 ORDER BY creada_en DESC LIMIT n` + `noLeidas` | `notificaciones (cliente_id, creada_en DESC)` y `notificaciones_no_leidas_idx` | `Index Scan` y `Index Only Scan` |
| `clientes-lista` | `GET /admin/clientes?pagina=1&tamano=10` y con `q=ram` (16) | §7.1 de la SPEC 16 | `clientes (creado_en DESC)`; con `q`, `Seq Scan` aceptado (5 000 filas, < 10 ms) | `Index Scan` sin `q` |
| `clientes-lote` | Mismo endpoint (16) | `LATERAL` de nutrición y último pedido | `registros_nutricionales (cliente_id, creado_en DESC)`, `controles_diarios (cliente_id, fecha)`, `pedidos (cliente_id, dia DESC)` | `Index Scan` dentro de `Nested Loop` |
| `menu-del-dia` | `GET /menu/del-dia?fecha=hoy` (12) y `GET /admin/menu-del-dia` (08) | `menus_dia_platos dia=hoy JOIN platos` | `menus_dia_platos (dia, categoria_id, orden)` | `Seq Scan` aceptado si `menus_dia_platos` < 10 000 filas; además está en caché |
| `outbox` | publicador (02) | `procesado_en IS NULL ORDER BY ocurrido_en LIMIT 100 FOR UPDATE SKIP LOCKED` | `eventos_outbox (procesado_en, ocurrido_en)` | `Index Scan` con 200 000 procesadas |

Si una consulta falla el criterio, se diagnostica (índice que falta, filtro que no usa el índice, `OFFSET` grande, plan genérico) y se propone el cambio con su plan antes y después. No se crea un índice sin ese plan.

### 5.3 Prueba de carga con k6

**Herramienta**: k6 en Docker (`grafana/k6:0.54.0`). Es un binario de Go, no un paquete npm: **no agrega dependencias** al proyecto. Se elige sobre autocannon porque tiene escenarios simultáneos, umbrales por etiqueta y subidas multipart sin escribir un orquestador propio.

**Paso 1 · Fixtures** (`pnpm perf:preparar`, `tsx scripts/perf/preparar-carga.ts`):
- Se niega a correr con `NODE_ENV=production` o con un host de base que no sea local.
- Elige:
  - 100 clientes con pedido de hoy (sondeo del seguimiento);
  - los 21 usuarios del equipo;
  - 50 clientes **sin** pedido de hoy, con control de hoy y dirección (ráfaga de pedidos).
- Para cada uno crea una fila en `sesiones` y firma un JWT de acceso con `JWT_CLAVE_PRIVADA` y los mismos claims de las SPEC 04/05 (incluido el id de sesión), con 30 minutos de vida. No pasa por Google ni por la contraseña.
- Genera un `csrf_token` por usuario.
- Para los 50 compradores arma el cuerpo de `POST /pedidos` de la SPEC 13 con el menú de hoy y una `Idempotency-Key` UUID v7 nueva.
- Escribe `perf/fixtures/clientes.json`, `equipo.json`, `compradores.json` y copia `prisma/seed/assets/comprobante-demo.png` a `perf/fixtures/comprobante.png`. La carpeta `perf/fixtures/` está en `.gitignore` (contiene tokens).

**Paso 2 · Escenarios** (`perf/k6/carga.js`):

| Escenario | Ejecutor | Qué hace | Por qué |
|---|---|---|---|
| `clientes_sondeo` | `constant-vus`, 100 VU, 5 min | `GET /me/pedidos/activo` cada 15 s; `GET /me/notificaciones` cada 30 s | Seguimiento (15 s) y campana (30 s) de la web del cliente |
| `equipo_sondeo` | `constant-vus`, 20 VU, 5 min | Administrador: `GET /admin/dashboard` + `GET /admin/pagos/pendientes`. Cocinero: `GET /admin/cocina/pedidos` + `GET /admin/contadores`. Repartidor: `GET /admin/mis-entregas` + `GET /admin/contadores`. Cada 15 s | Sondeo de 15 s del admin |
| `rafaga_pedidos` | `per-vu-iterations`, 50 VU × 1, empieza a los 2 min | `POST /pedidos` multipart con comprobante | Los 50 que piden a las 10:59, justo antes de la hora límite (la semilla tiene `ignorar_horario = true`, así que la hora real no importa) |

```js
import http from "k6/http";
import { check, sleep } from "k6";
import { Counter } from "k6/metrics";
import { SharedArray } from "k6/data";

const API = __ENV.API || "http://host.docker.internal:4000/api/v1";
const ORIGEN_CLIENTE = __ENV.ORIGEN_CLIENTE || "http://localhost:3004";
const ORIGEN_ADMIN = __ENV.ORIGEN_ADMIN || "http://127.0.0.1:3005";

const clientes = new SharedArray("clientes", () => JSON.parse(open("../fixtures/clientes.json")));
const equipo = new SharedArray("equipo", () => JSON.parse(open("../fixtures/equipo.json")));
const compradores = new SharedArray("compradores", () => JSON.parse(open("../fixtures/compradores.json")));
const comprobante = open("../fixtures/comprobante.png", "b");
const errores5xx = new Counter("errores_5xx");

export const options = {
  scenarios: {
    clientes_sondeo: { executor: "constant-vus", vus: 100, duration: "5m", exec: "sondeoCliente" },
    equipo_sondeo: { executor: "constant-vus", vus: 20, duration: "5m", exec: "sondeoEquipo" },
    rafaga_pedidos: { executor: "per-vu-iterations", vus: 50, iterations: 1, startTime: "2m", maxDuration: "1m", exec: "crearPedido" },
  },
  thresholds: {
    "http_req_duration{tipo:lectura}": ["p(95)<200"],
    "http_req_duration{tipo:pedido}": ["p(95)<500"],
    "checks{tipo:pedido}": ["rate==1"],
    errores_5xx: ["count==0"],
  },
};

function cabeceras(usuario, origen) {
  return {
    Cookie: `__Host-at=${usuario.at}; csrf_token=${usuario.csrf}`,
    "X-CSRF-Token": usuario.csrf,
    Origin: origen,
  };
}

function registrar(respuesta) {
  if (respuesta.status >= 500) errores5xx.add(1);
  return respuesta;
}

function leer(ruta, usuario, origen) {
  const respuesta = registrar(http.get(`${API}${ruta}`, { headers: cabeceras(usuario, origen), tags: { tipo: "lectura", nombre: ruta.split("?")[0] } }));
  check(respuesta, { "lectura 200": (r) => r.status === 200 }, { tipo: "lectura" });
}

export function sondeoCliente() {
  const cliente = clientes[(__VU - 1) % clientes.length];
  leer("/me/pedidos/activo", cliente, ORIGEN_CLIENTE);
  if (__ITER % 2 === 0) leer("/me/notificaciones", cliente, ORIGEN_CLIENTE);
  sleep(15);
}

export function sondeoEquipo() {
  const usuario = equipo[(__VU - 1) % equipo.length];
  if (usuario.rol === "administrador") {
    leer("/admin/dashboard", usuario, ORIGEN_ADMIN);
    leer("/admin/pagos/pendientes?pagina=1&tamano=10", usuario, ORIGEN_ADMIN);
  } else if (usuario.rol === "cocinero") {
    leer("/admin/cocina/pedidos", usuario, ORIGEN_ADMIN);
    leer("/admin/contadores", usuario, ORIGEN_ADMIN);
  } else {
    leer("/admin/mis-entregas?pagina=1&tamano=10", usuario, ORIGEN_ADMIN);
    leer("/admin/contadores", usuario, ORIGEN_ADMIN);
  }
  sleep(15);
}

export function crearPedido() {
  const comprador = compradores[__VU - 1];
  const cuerpo = {
    datos: JSON.stringify(comprador.pedido),
    comprobante: http.file(comprobante, "comprobante.png", "image/png"),
  };
  const respuesta = registrar(http.post(`${API}/pedidos`, cuerpo, {
    headers: { ...cabeceras(comprador, ORIGEN_CLIENTE), "Idempotency-Key": comprador.claveIdempotencia },
    tags: { tipo: "pedido" },
  }));
  check(respuesta, { "pedido 201": (r) => r.status === 201 }, { tipo: "pedido" });
}
```

Los nombres de campo `datos` y `comprobante` del multipart son los de la SPEC 13 §6.1.

**Paso 3 · Ejecución**:

```sh
docker compose --profile perf up -d postgres-perf
pnpm db:desplegar
pnpm db:semilla --solo-catalogos
pnpm db:semilla:volumen
pnpm build
NODE_ENV=development node --env-file=.env.perf dist/main.js
pnpm perf:preparar
docker run --rm -i -v "$PWD/perf:/perf" -w /perf/k6 -e API=http://host.docker.internal:4000/api/v1 grafana/k6:0.54.0 run --summary-export=/perf/resultados/carga.json carga.js
```

- Se mide sobre `pnpm build` + `node dist/main.js`, nunca sobre `pnpm dev` (el modo vigilancia distorsiona).
- `THROTTLE_LIMITE` alto en `.env.perf`: todo sale de una sola IP y el límite de 100/min la bloquearía. El throttle se prueba aparte en los e2e.
- Se corre 3 veces y se anota la mediana de cada p95 en el informe, con la máquina (CPU, RAM) y el commit.

**Objetivos**:

| Métrica | Objetivo |
|---|---|
| p95 de lecturas (`tipo:lectura`) | < 200 ms |
| p95 de `POST /pedidos` | < 500 ms |
| `POST /pedidos` con 201 | 50 de 50 (ni 409 ni 5xx; cada comprador es distinto) |
| Respuestas 5xx | 0 |
| Conexiones en `pg_stat_activity` durante la carga | ≤ `connection_limit` (10) + máximo de pg-boss (4) por instancia |

Después de la carga se consultan `pg_stat_statements` (§5.2) y los trabajos de `imagenes.procesar`: las 50 capturas quedan `listo` en menos de 30 s y ninguna petición esperó a `sharp`.

### 5.4 Verificación de N+1 (contador de consultas)

- `shared/infrastructure/prisma/contador-consultas.ts`: `AsyncLocalStorage<{ consultas: number }>`.
- `ContadorConsultasInterceptor` (solo se registra si `NODE_ENV === "test"` o `PERF_CONTAR_CONSULTAS === "true"`): abre el almacén al inicio de la petición y, al terminar, pone la cabecera `X-Consultas-Bd: <n>`.
- `PrismaService` agrega una extensión `query: { $allOperations }` que suma 1 al almacén activo en cada operación, incluidas `$queryRaw` y `$executeRaw`. Las consultas de los trabajos de cola no cuentan (no hay almacén).
- `PERF_CONTAR_CONSULTAS` se agrega al esquema de entorno (booleano, por defecto `false`); en producción debe ser `false` (Zod lo rechaza si `NODE_ENV=production` y vale `true`).

Prueba e2e `test/e2e/rendimiento/n-mas-uno.e2e-spec.ts`: cada lista se llama con `tamano=1` y con `tamano=50` sobre datos con al menos 50 filas, y las dos respuestas deben tener el mismo `X-Consultas-Bd`, además del techo:

| Endpoint | Techo |
|---|---|
| `GET /admin/clientes` | 4 |
| `GET /admin/clientes/{id}/pedidos`, `/comentarios` | 3 |
| `GET /admin/pagos/pendientes` | 2 |
| `GET /admin/pedidos` | 3 |
| `GET /admin/cocina/pedidos` | 2 |
| `GET /admin/mis-entregas`, `/admin/entregas/asignados` | 4 |
| `GET /me/pedidos?mes=` | 2 |
| `GET /me/notificaciones` | 3 |

Si una spec anterior necesita más consultas por diseño, el techo se sube aquí con la razón escrita; la igualdad entre `tamano=1` y `tamano=50` no se negocia.

### 5.5 Compresión

E2E `test/e2e/rendimiento/compresion.e2e-spec.ts`:

| Petición | Esperado |
|---|---|
| `GET /admin/pedidos?tamano=50` con `Accept-Encoding: br, gzip` (JSON > 1 KB) | `Content-Encoding: br`, `Vary: Accept-Encoding` |
| Misma con `Accept-Encoding: gzip` | `Content-Encoding: gzip` |
| `GET /salud` (< 1 KB) | sin `Content-Encoding` |
| `GET /archivos/<foto>.webp` | sin `Content-Encoding` (la imagen ya está comprimida) |

Comprobación manual para el informe:

```sh
curl -s -o /dev/null -D - -H "Accept-Encoding: br" -H "Cookie: __Host-at=$TOKEN" http://localhost:4000/api/v1/admin/pedidos?tamano=50
```

Se anota el tamaño con y sin compresión de las 3 respuestas más grandes.

### 5.6 Caché e invalidación

E2E `test/e2e/rendimiento/cache.e2e-spec.ts` (con `X-Consultas-Bd`):

| Caso | Esperado |
|---|---|
| `GET /config/entrega` dos veces | Segunda con `X-Consultas-Bd: 0` |
| `GET /config/proveedor`, `GET /pagos/datos`, `GET /catalogo/ejercicios` dos veces | Segunda con 0 |
| `GET /menu/del-dia` dos veces | La segunda hace menos consultas que la primera (la parte compartida del menú sale de la caché; lo que depende del cliente, como su control de hoy, sí se lee) |
| `PUT /admin/configuracion/franjas` y luego `GET /config/entrega` | La franja nueva aparece en la primera lectura (invalidación en el mismo proceso) |
| Quitar un plato del menú de hoy y luego `GET /menu/del-dia` | El plato ya no aparece |

Integración `test/integration/cache-varias-instancias.int-spec.ts`: dos aplicaciones Nest sobre la misma base. Un cambio de configuración hecho en la A se ve en la B en menos de 5 s (evento `configuracion.cambiada` vía outbox, publicador cada 2 s).

### 5.7 Tiempos límite de servicios externos (plan B)

Los adaptadores reciben su transporte HTTP por constructor para poder inyectar un doble lento en pruebas.

| Servicio | Límite | Doble de prueba | Plan B esperado |
|---|---|---|---|
| Google (verificar ID token, SPEC 05) | 5 s | Transporte que tarda 6 s | `POST /sesion/google` responde en ≤ 5,5 s con el error de la SPEC 05 (503 `SERVICIO_NO_DISPONIBLE`, "No pudimos conectar con Google. Inténtalo de nuevo en unos segundos.") y no crea cliente ni sesión |
| Nominatim (`GET /geo/direccion`, SPEC 09) | 4 s | Transporte que tarda 6 s | Responde en ≤ 4,5 s con `200 { direccion: null, distrito: null, zonaId: <calculada con las cajas de las zonas> }`. El fallo **no** se guarda en caché |
| Servidor de imágenes (SPEC 02) | 10 s | Transporte que tarda 12 s | El trabajo `imagenes.procesar` falla y reintenta; ninguna petición HTTP espera |
| SMTP (SPEC 17) | 10 s conexión / 20 s socket | SMTP que acepta y no responde | El trabajo `correo.enviar` reintenta; `POST /reclamaciones` responde 201 |
| Postgres (`statement_timeout` 5 s) | 5 s | `SELECT pg_sleep(6)` dentro de una consulta de prueba | La petición responde 503 `SERVICIO_NO_DISPONIBLE` en ≤ 5,5 s (el filtro de la SPEC 02 §6.4 traduce el código `57014`) |

### 5.8 Trazas en Jaeger

- `docker compose --profile trazas up -d jaeger` (`jaegertracing/all-in-one:1.62.0`, OTLP HTTP en 4318, interfaz en 16686), definido en el `docker-compose.yml` de la SPEC 01 (§7, paso 5).
- `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318`, `OTEL_SERVICE_NAME=ambrosia-backend`.
- En desarrollo se muestrea el 100 %. En producción: `OTEL_TRACES_SAMPLER=parentbased_traceidratio` y `OTEL_TRACES_SAMPLER_ARG=0.2`; las peticiones lentas igual quedan en el log de `peticion-lenta.interceptor.ts` (> 500 ms).

Se comprueba y se guarda una captura de cada traza en `perf/trazas/`:

| Traza | Tramos que deben verse |
|---|---|
| `POST /pedidos` | Fastify → caso de uso → `prisma:client:operation` → `prisma:engine:db_query` (varias, dentro de la transacción) → envío a pg-boss. Sin tramo de `sharp` |
| `GET /admin/clientes` | Dos grupos de consultas Prisma que se solapan (paralelo) |
| `GET /geo/direccion` | Tramo HTTP saliente a Nominatim con su duración |
| Trabajo `correo.enviar` | Tramo del trabajo enlazado al evento |

El `traceId` de cada respuesta de error (`application/problem+json`) se busca en Jaeger y debe existir.

### 5.9 Métricas web reales (p75)

`GET /api/v1/admin/metricas-web/resumen?dias=7` (SPEC 02, solo `administrador`). Esta spec fija su respuesta:

```ts
ResumenMetricasWebDto = {
  dias: number;
  desde: string;
  items: {
    app: "cliente" | "admin";
    ruta: string;
    nombre: "LCP" | "INP" | "CLS" | "FCP" | "TTFB";
    p75: number;
    muestras: number;
    calificacion: "good" | "needs-improvement" | "poor";
  }[];
}
```

- `dias` 1–90 (por defecto 7).
- Solo se devuelven combinaciones con `muestras ≥ 30`.
- `calificacion` del p75 con los umbrales de §4 (LCP 2 500 ms, INP 200 ms, CLS 0,1, FCP 1 800 ms, TTFB 800 ms; "poor" a partir de LCP 4 000, INP 500, CLS 0,25, FCP 3 000, TTFB 1 800).
- Consulta: `percentile_cont(0.75) WITHIN GROUP (ORDER BY valor)` agrupada por `app, ruta, nombre`, sobre `metricas_web (app, nombre, creada_en)`.

Recepción (`POST /metricas-web`, ya ajustada en la SPEC 02 §6.10 a lo que envían las webs, §10.2):
- `nombre` hasta 32 caracteres y `valor` ≥ 0.
- `calificacion` opcional; si falta, la calcula el servidor con los umbrales.
- `id` hasta 128 caracteres; `ruta` hasta 512 (se guarda normalizada y recortada a 200).
- `ruta` normalizada antes de guardar: los segmentos UUID se cambian por `[id]` y los códigos `AM-\d+` por `[codigo]` (`/plato/0192…` → `/plato/[id]`). Sin esto, cada plato sería una ruta distinta y nunca llegaría a 30 muestras.
- `nombre` fuera de `LCP|INP|CLS|FCP|TTFB` → se descarta con 204 (no 422: `sendBeacon` no lee la respuesta).

Los p75 de las 3 rutas más visitadas de cada web van al informe (laboratorio aparte de usuarios reales, como pide la guía).

### 5.10 Pool y región

- Prisma: `connection_limit=10` por instancia (SPEC 01). pg-boss abre su propio pool: se fija `max: 4` en su constructor (SPEC 02).
- Regla: `instancias × (10 + 4) ≤ max_connections − 10`. Con el `max_connections = 100` por defecto, hasta 6 instancias.
- Con un pooler en modo transacción (por ejemplo PgBouncer o Supavisor): `pgbouncer=true` en la URL de Prisma y una URL directa aparte para migraciones y pg-boss (pg-boss usa `LISTEN/NOTIFY` y bloqueos de sesión que el modo transacción no admite).
- `pnpm perf:latencia-bd` (`tsx scripts/perf/latencia-bd.ts`): 200 `SELECT 1` seguidos; imprime p50 y p95. Criterio: **p50 < 2 ms** = misma región. Más de 10 ms indica otra región o zona: se corrige el despliegue antes de tocar código (guía #19).
- Durante la carga, cada 5 s: `SELECT count(*) FROM pg_stat_activity WHERE datname = current_database()`. Si el p95 sube y el conteo está en el máximo, el cuello es el pool: se anota y se decide con datos (subir el límite o reducir trabajo por petición).

## 6 · Endpoints

| Método | Ruta | Roles | Entrada | Salida | Errores |
|---|---|---|---|---|---|
| `GET` | `/api/v1/admin/metricas-web/resumen` | administrador | `?dias=1..90` | `200 ResumenMetricasWebDto` (§5.9) | 401, 403 `SIN_PERMISO`, 422 `VALIDACION` (`dias` fuera de rango) |
| `POST` | `/api/v1/metricas-web` | público | §5.9 | `204` | 403 `CSRF_INVALIDO` (origen no permitido), 429 |

Cabecera de diagnóstico (no es un endpoint): `X-Consultas-Bd` en toda respuesta, solo con `NODE_ENV=test` o `PERF_CONTAR_CONSULTAS=true`.

Cabeceras de caché del navegador que esta spec deja fijas (guía #27):

| Respuesta | `Cache-Control` |
|---|---|
| `/me/**`, `/admin/**`, `/sesion`, `/pedidos`, `/chat/**` | `no-store` (datos privados) |
| `/archivos/<foto_plato>` | `public, max-age=31536000, immutable` (SPEC 02) |
| `/archivos/<comprobante o adjunto>` | `private, no-store` (SPEC 02) |
| `/config/entrega`, `/config/proveedor`, `/pagos/datos`, `/catalogo/ejercicios`, `/menu/**` | sin `Cache-Control` explícito (`no-cache` implícito). TanStack Query ya evita repetirlas en el navegador; no se agrega caché del navegador sin medición |

Se implementa con un interceptor global `CacheControlInterceptor` que pone `no-store` por defecto en rutas no públicas y respeta lo que fije el controlador.

## 7 · Infraestructura

| Pieza | Archivo | Nota |
|---|---|---|
| Semilla de volumen | `prisma/seed/volumen.ts`, `prisma/seed/aleatorio.ts` | §5.1 |
| Scripts | `scripts/perf/explicar.ts`, `scripts/perf/preparar-carga.ts`, `scripts/perf/latencia-bd.ts` | No se compilan en `dist` (`tsconfig.build.json` los excluye) |
| k6 | `perf/k6/carga.js` | JavaScript de k6, sin dependencias |
| Umbrales | `perf/umbrales.ts` | §4 |
| Salidas | `perf/explain/`, `perf/resultados/`, `perf/trazas/` | Se versionan los resúmenes; `perf/fixtures/` va en `.gitignore` |
| Contador | `src/shared/infrastructure/prisma/contador-consultas.ts`, `src/shared/infrastructure/http/interceptors/contador-consultas.interceptor.ts` | §5.4 |
| Cache-Control | `src/shared/infrastructure/http/interceptors/cache-control.interceptor.ts` | §6 |
| Docker Compose | perfiles `perf` (`postgres-perf`) y `trazas` (`jaeger`) | §5.2, §5.8 |
| Informe | `PERF_BASELINE.md` en la raíz | §7.1 |

Scripts de `package.json`:

| Script | Comando |
|---|---|
| `db:semilla:volumen` | `tsx prisma/seed/volumen.ts` |
| `perf:explicar` | `tsx scripts/perf/explicar.ts` |
| `perf:preparar` | `tsx scripts/perf/preparar-carga.ts` |
| `perf:latencia-bd` | `tsx scripts/perf/latencia-bd.ts` |
| `test:rendimiento` | `jest --selectProjects e2e --runInBand test/e2e/rendimiento` |

Variables nuevas en `.env.example` y en el esquema Zod: `PERF_CONTAR_CONSULTAS=false`. Se documentan las de OpenTelemetry estándar (`OTEL_SERVICE_NAME`, `OTEL_TRACES_SAMPLER`, `OTEL_TRACES_SAMPLER_ARG`), que lee `NodeSDK` directamente.

### 7.1 Plantilla de `PERF_BASELINE.md`

Ficha de la guía adaptada al backend. Se llena en esta spec y se actualiza en cada cambio de rendimiento.

```markdown
# Línea base de rendimiento · ambrosia-backend

## Ficha de auditoría

| Campo | Valor |
|---|---|
| App | ambrosia-backend (API de la web del cliente y del admin) |
| Fecha | |
| Rama / commit | |
| Responsable | |
| Entorno | Hosting, región de la API, región de la base |
| Máquina de medición | CPU, RAM, sistema |
| Datos | Semilla de volumen (5 000 clientes, 100 000 pedidos, 90 días) |
| Fuente de datos | Laboratorio (k6, EXPLAIN, Jaeger) / usuarios reales (metricas_web) |

## 01 · Línea base y resultado

| Métrica | Referencia | Antes | Después |
|---|---|---|---|
| p95 lecturas (k6) | < 200 ms | | |
| p95 POST /pedidos (k6) | < 500 ms | | |
| Respuestas 5xx (k6) | 0 | | |
| Consulta más lenta (pg_stat_statements) | < 50 ms | | |
| Latencia a la base p50 | < 2 ms | | |
| LCP p75 web cliente (ruta más visitada) | ≤ 2,5 s | | |
| INP p75 web cliente | ≤ 200 ms | | |
| CLS p75 web cliente | ≤ 0,1 | | |
| LCP p75 admin (ruta más visitada) | ≤ 2,5 s | | |
| INP p75 admin | ≤ 200 ms | | |
| CLS p75 admin | ≤ 0,1 | | |

## Planes de las consultas críticas

| Consulta | Índice usado | Nodo | Tiempo (ms) | Buffers | Estado |
|---|---|---|---|---|---|

## Consultas por petición

| Endpoint | tamano=1 | tamano=50 | Techo | Estado |
|---|---|---|---|---|

## Tamaño de respuestas

| Endpoint | Sin comprimir | Brotli |
|---|---|---|

## 02 · Mejoras aplicadas

| # | Cambio / commit | Antes | Después |
|---|---|---|---|

## 03 · Revisado y descartado

| # | Punto | Motivo / evidencia |
|---|---|---|

## 04 · Próximos pendientes

| # | Mejora | Impacto (A/M/B) | Esfuerzo (A/M/B) | Responsable |
|---|---|---|---|---|

## 05 · Validación bajo condiciones difíciles

| Prueba | Resultado | Observaciones |
|---|---|---|
| Google lento (6 s) | Usable / Con problemas | |
| Nominatim lento (6 s) | Usable / Con problemas | |
| SMTP caído | Usable / Con problemas | |
| Ráfaga de 50 pedidos | Usable / Con problemas | |
| Pruebas | Correctas / Fallidas / No ejecutadas | |
| Decisión final | Conservar / Revertir / Repetir medición | |

## Criterio de cierre

La optimización queda documentada solo cuando se puede mostrar qué se cambió, por qué, cómo se probó y qué pasó con la métrica.
```

## 8 · Rendimiento

### 8.1 Auditoría de los 31 puntos (backend y base de datos)

Estados: **Aplica** (con la spec que lo implementa y cómo se comprueba aquí), **Webs** (lo resuelven las webs en sus specs de rendimiento (`ambrosia-frontend` SPEC 20, `ambrosia-admin` SPEC 25); el backend solo acompaña), **No aplica** (con el motivo).

| # | Punto | Estado | Dónde y cómo | Comprobación en esta spec |
|---|---|---|---|---|
| 01 | Skeletons | Webs | Cliente SPEC 20 (`EsqueletoPantalla`…), admin SPEC 25. El backend no pinta interfaz | — |
| 02 | Imágenes WebP/AVIF | Aplica | SPEC 02 §6.8 y 08: fotos re-codificadas a WebP 1600 px + variante `@480`; capturas y adjuntos a WebP. Las webs sirven con `next/image` (AVIF/WebP) | `GET /archivos/<foto>` responde `image/webp`; tamaño anotado |
| 03 | Sin llamadas duplicadas | Aplica + Webs | DTO que traen lo que la pantalla necesita: `ResumenDiaDto.contadores` (15), ficha con todo el resumen (16). Webs: TanStack Query, `PrecargaInicial` | El escenario `equipo_sondeo` del admin no llama a `/admin/contadores` desde el dashboard |
| 04 | Debounce | Webs | Búsquedas de clientes y pedidos en el admin. Backend: throttle de `/geo/direccion` 30/min (SPEC 02) | — |
| 05 | Paginación | Aplica | `?pagina=&tamano=` ≤ 50 en todas las listas que crecen (06, 14, 15, 16, 13 notificaciones). `/me/pedidos?mes=` acotado a un mes (≤ 31) | e2e: `tamano=51` → 422 en cada lista |
| 06 | Estáticos desde CDN | Webs + Aplica | Webs: `assetPrefix` con `URL_CDN`. Backend: fotos con `immutable`, listas para CDN; producción con servidor de imágenes (P1) | Cabecera `Cache-Control` de la foto |
| 07 | Cola de trabajos | Aplica | `pg-boss` + outbox (02): correos (17), notificaciones (13, 14, 15), imágenes (02, 08, 13) | Ráfaga de pedidos sin tramo de `sharp`; `POST /reclamaciones` con SMTP caído responde 201 |
| 08 | N+1 | Aplica | `relationJoins` (03), consultas por lote con `unnest` + `LATERAL` (16) | §5.4 |
| 09 | Compresión | Aplica | `@fastify/compress` Brotli/gzip > 1 KB (02). Las webs: Next/CDN | §5.5 |
| 10 | Caché con TTL e invalidación | Aplica (sin Redis) | En memoria (02): configuración, proveedor, feriados (07), menú (12), catálogos (10). Invalidación al escribir y por evento entre instancias | §5.6 |
| 11 | Dependencias sin usar | Aplica | Lista cerrada (01 §6). Revisión con `pnpm dlx knip` (se ejecuta sin instalarlo) | Sin dependencias ni exportaciones sin uso en el informe |
| 12 | Timeouts con plan B | Aplica | Google 5 s (05), Nominatim 4 s (09), servidor de imágenes 10 s (02), `statement_timeout` 5 s (02), interceptor por petición (02), SMTP en el trabajo (17) | §5.7 |
| 13 | Streaming de IA | No aplica | El asistente es un motor de reglas (11), responde de una vez en < 100 ms. La web simula el texto progresivo (`useTextoProgresivo`) | — |
| 14 | Interfaz optimista | Webs | Cliente: ingredientes; admin: menú del día, cocina, pagos, entregas. El backend acompaña con 409 `CONFLICTO` / `TRANSICION_INVALIDA` claros para que la web revierta. Nunca en el pago del cliente | — |
| 15 | Lazy loading de imágenes | Webs | `next/image` | — |
| 16 | Peticiones en paralelo | Aplica | `Promise.all` en dashboard (15), ficha y lista de clientes (16), proveedor y feriados (17), página + conteo en todas las listas | Trazas con tramos solapados (§5.8) |
| 17 | Índices | Aplica | SPEC 03 §6, cada uno con su consulta | §5.2 |
| 18 | Trazas | Aplica | OpenTelemetry + interceptor de peticiones lentas (02) | §5.8 |
| 19 | Misma región | Aplica (despliegue, P3) | API y Postgres en la misma región | §5.10 `perf:latencia-bd` |
| 20 | SSR/SSG | Webs / No aplica | Webs: páginas legales indexables y Server Components. El backend es una API JSON | — |
| 21 | Scripts de terceros | Webs | Google Identity Services solo en `/ingresar` y cargado después de la página (SPEC 19) | — |
| 22 | JavaScript por página | Webs | App Router + `next/dynamic` (admin SPEC 25) | — |
| 23 | Listas virtualizadas | No aplica | Ninguna lista pasa de 50 filas porque el backend pagina | — |
| 24 | Solo columnas necesarias | Aplica | `select` explícito en todos los repositorios; capturas solo por `GET /admin/pagos/{id}/captura` (14); `pedidos` nunca con `SELECT *` | Revisión: `grep -rn "findMany(" src` sin `select` → 0; tamaño de respuestas en el informe |
| 25 | Pool de conexiones | Aplica | `connection_limit=10` (01) + pg-boss `max: 4`; `pgbouncer=true` solo con pooler | §5.10 |
| 26 | Re-renders | Webs | `reactCompiler` en las dos webs | — |
| 27 | Caché del navegador | Aplica (parcial) | Fotos `immutable`; datos privados `no-store` (§6). Sin caché del navegador en la API pública hasta medir | e2e de cabeceras |
| 28 | Varias instancias | Aplica (diseño) | App sin estado (sesión en cookie), pg-boss coordina trabajos, caché e invalidación por evento por instancia (02). El balanceador es del despliegue (P3) | Integración con dos instancias (§5.6) |
| 29 | Fuentes propias | Webs | `next/font`, Outfit 600 (cliente) y 600/800 (admin) | — |
| 30 | Métricas reales | Aplica | `POST /metricas-web` + `GET /admin/metricas-web/resumen` (02, ajustado en §5.9) | Informe con p75 |
| 31 | Gama baja y red lenta | Webs + Aplica | Webs: pruebas con CPU 4× y 3G. Backend: respuestas comprimidas y paginadas; la mayor respuesta de lista < 50 KB sin comprimir | Tamaños en el informe |

### 8.2 Puntos que esta spec cierra

| # | Cómo | Comprobación |
|---|---|---|
| 05, 08, 17, 24 | Planes y contador de consultas sobre volumen real | §5.2, §5.4 |
| 07, 12, 16, 18 | Carga, dobles lentos y trazas | §5.3, §5.7, §5.8 |
| 09, 10, 27 | Compresión, caché e invalidación, cabeceras | §5.5, §5.6, §6 |
| 19, 25, 28 | Latencia a la base, pool, dos instancias | §5.10, §5.6 |
| 30 | Resumen p75 | §5.9 |

### 8.3 No hacer por reflejo

Reglas de la guía aplicadas a este backend. Cada una se rompe solo con una medición escrita en `PERF_BASELINE.md`.

1. **No agregar Redis**: la caché en memoria cubre los datos repetidos (configuración, menú, proveedor, feriados). Redis solo si hay varias instancias **y** la invalidación por evento no alcanza, medido.
2. **No cachear datos por usuario** (pedido activo, notificaciones, control de hoy, fichas): cambian a cada rato y la consulta por índice ya tarda < 5 ms.
3. **No agregar WebSocket**: el sondeo de 15 s con 100 clientes son ≈ 7 peticiones por segundo; la API las responde con holgura.
4. **No agregar índices sin plan**: cada índice nuevo trae su `EXPLAIN` antes y después. Las tablas pequeñas no llevan índices extra.
5. **No pasar a `pg_trgm`** en la búsqueda de clientes hasta tener más de 10 000 clientes o un plan > 50 ms.
6. **No crear vistas materializadas ni tablas de resumen** para el dashboard: los conteos del día usan el índice y tardan < 20 ms.
7. **No usar réplicas de lectura, microservicios ni más colas**: un monolito con una base atiende la carga esperada.
8. **No subir `connection_limit`** sin ver el pool saturado en la carga.
9. **No poner caché del navegador en la API** sin un problema medido; TanStack Query ya comparte las respuestas en cada web.
10. **No optimizar sin la línea base**: primero `PERF_BASELINE.md`, después el cambio, después la nueva medición.

## 9 · Seguridad

- Los scripts de medición se niegan a correr en producción o contra una base que no sea local.
- `perf/fixtures/` contiene tokens válidos 30 minutos: está en `.gitignore` y se borra al terminar (`pnpm perf:preparar --limpiar` borra fixtures y las sesiones creadas).
- `X-Consultas-Bd` nunca sale en producción (Zod impide `PERF_CONTAR_CONSULTAS=true` con `NODE_ENV=production`): revela detalles internos.
- `THROTTLE_LIMITE` alto solo en `.env.perf`.
- La semilla de volumen usa correos `@ambrosia.test` y nombres sintéticos; nunca datos reales.
- Las capturas de Jaeger no deben mostrar PII: los atributos de los tramos de Prisma no llevan parámetros (la instrumentación de Prisma no los incluye por defecto; se verifica).

## 10 · Uso en las webs

### 10.1 Cómo aprovechan las webs lo que hace el backend

| Mecanismo de la web | Archivo | Qué espera del backend |
|---|---|---|
| Sondeo de 15 s del seguimiento, solo mientras el pedido está en curso | `ambrosia-frontend/src/modulos/seguimiento/componentes/hooks/use-pedido-activo.ts` (`INTERVALO_SEGUIMIENTO_MS = 15_000`) | `GET /me/pedidos/activo` por índice único, < 20 ms |
| Campana cada 30 s | `ambrosia-frontend/src/modulos/notificaciones/componentes/hooks/use-notificaciones.ts` (`SONDEO_NOTIFICACIONES_MS = 30_000`) | `GET /me/notificaciones` con `noLeidas` por índice parcial |
| Sondeo de 15 s del admin, sin sondear en segundo plano (`refetchIntervalInBackground: false`) | `ambrosia-admin/src/modulos/{cocina,dashboard,entregas,pagos}/componentes/hooks/*` | Listas paginadas y contadores por índice |
| Dashboard con un solo pedido cada 15 s | `ambrosia-admin/src/modulos/dashboard/componentes/hooks/use-resumen-dia.ts` | `ResumenDiaDto.contadores` (SPEC 15) |
| Paginación de 10 (listas) y 5 (ficha) | admin: `TAMANO_PAGINA_CLIENTES`, `TAMANO_PAGINA_FICHA` y las listas de pagos y entregas | `?pagina=&tamano=` ≤ 50 |
| Captura aparte | admin: `GET /admin/pagos/{id}/captura` al abrir la ventana | Las listas no traen captura (SPEC 14) |
| Tiempo límite por petición | `ambrosia-frontend/src/shared/infraestructura/http/http-client.ts` (`TIEMPO_LIMITE_MS = 15_000`) y `ambrosia-admin/src/shared/infraestructura/http/cliente-http.ts` (10 s) | Que el servidor corte antes que el cliente (ver §10.3) |
| Métricas reales | `MedirVitales` + `ReportadorMetricas` en las dos webs con `NEXT_PUBLIC_URL_METRICAS` | `POST /metricas-web` (SPEC 02, ajustado en §5.9) |

### 10.2 `// TODO:` de métricas

| Archivo:línea | Texto | Resolución |
|---|---|---|
| `ambrosia-frontend/src/shared/infraestructura/metrics/beacon-metrics-reporter.ts:28` | `// TODO: definir con el backend el endpoint real de métricas (NEXT_PUBLIC_URL_METRICAS) en la SPEC 16.` | `NEXT_PUBLIC_URL_METRICAS=/api/v1/metricas-web` (ruta relativa, mismo origen). Se quita el TODO en la SPEC 19 |
| `ambrosia-admin/src/shared/infraestructura/metrics/reportador-beacon.ts:20` | `// TODO: POST NEXT_PUBLIC_URL_METRICAS cuando el backend publique el endpoint de métricas (SPEC 20).` | Igual; se quita el TODO en la SPEC 20 |

El mapeo de estos TODO ya figura en la SPEC 02 §9; aquí se agrega lo que hace falta para que funcione de verdad.

### 10.3 Cambios que piden las webs (se hacen en las SPEC 19 y 20)

1. **Tipo del `Blob` de `sendBeacon`** (decidido, `CEREBRO.md` §14): las dos webs envían hoy `new Blob([...], { type: "application/json" })`. Pasan a `type: "text/plain;charset=UTF-8"`, que el backend ya acepta (SPEC 02 §6.10). Con el mismo origen no hace falta, pero evita depender de CORS si algún día cambia el despliegue. Se verifica en Chrome con DevTools → Network.
2. **Mismo origen**: la URL es la ruta relativa `/api/v1/metricas-web`; los `rewrites` de cada web la llevan a `URL_BACKEND` (`CEREBRO.md` §2). `sendBeacon` envía las cookies de la web, que el endpoint ignora.
3. **CSP**: con el mismo origen, `connect-src 'self'` basta para la API y las métricas.
4. **Tiempo límite** (decidido): el interceptor del servidor corta a **9 s** (60 s en las rutas multipart, SPEC 02 §6.4) y responde 503 `SERVICIO_NO_DISPONIBLE`; la web del cliente corta a 15 s y el admin a 10 s, así el servidor libera el trabajo antes de que la web reintente. La carga de §5.3 confirma que ninguna petición legítima pasa de 8 s.

## 11 · Pruebas

| Tipo | Archivo | Casos |
|---|---|---|
| Unitarias | `contador-consultas.spec.ts` | 3 operaciones dentro del almacén → 3; fuera del almacén → no falla y no cuenta |
| Unitarias | `normalizar-ruta-metrica.spec.ts` | `/plato/0192f0a4-7c1e-7d3a-9a51-6f2b8c1d0e01` → `/plato/[id]`; `/pedidos/AM-1024` → `/pedidos/[codigo]`; `/menu-del-dia` igual |
| Unitarias | `calificacion-metrica.spec.ts` | LCP 2 400 → `good`; 3 000 → `needs-improvement`; 4 100 → `poor`; CLS 0,1 → `good` |
| Unitarias | `aleatorio.spec.ts` | `mulberry32(2026)` da la misma secuencia en dos corridas |
| Integración | `semilla-volumen.int-spec.ts` (con un volumen reducido por parámetro: 200 clientes, 2 000 pedidos) | Cumple `(cliente_id, dia)` único, `pedidos_totales`, y la distribución de hoy por etapas (±2 %) |
| Integración | `cache-varias-instancias.int-spec.ts` | §5.6 |
| Integración | `metricas-resumen.int-spec.ts` | 40 LCP de `/menu-del-dia` con valores 1..40 × 100 → `p75 = 3025` (percentile_cont), `muestras 40`, `needs-improvement`; una ruta con 10 muestras no aparece |
| E2E | `test/e2e/rendimiento/n-mas-uno.e2e-spec.ts` | §5.4 |
| E2E | `test/e2e/rendimiento/compresion.e2e-spec.ts` | §5.5 |
| E2E | `test/e2e/rendimiento/cache.e2e-spec.ts` | §5.6 |
| E2E | `test/e2e/rendimiento/tiempos-limite.e2e-spec.ts` | §5.7 |
| E2E | `test/e2e/rendimiento/cabeceras.e2e-spec.ts` | `no-store` en `/me/perfil`, `/admin/clientes`; `immutable` en una foto; sin `X-Consultas-Bd` con `PERF_CONTAR_CONSULTAS=false` |
| E2E | `test/e2e/metricas-web.e2e-spec.ts` | Cuerpo `text/plain` con `calificacion` ausente → 204 y fila con calificación calculada; `id` de 100 caracteres → 204 |
| Manual | `pnpm perf:explicar`, k6, Jaeger, `perf:latencia-bd` | Resultados en `PERF_BASELINE.md` |

## 12 · Criterios de aceptación

1. `pnpm db:semilla:volumen` deja los volúmenes de §3 (±1 %) en menos de 5 minutos y es reproducible (mismos conteos por etapa en dos corridas).
2. `pnpm perf:explicar` termina con código 0: las 15 consultas de §5.2 cumplen < 50 ms y sin `Seq Scan` sobre tablas de más de 10 000 filas (salvo las excepciones escritas en la tabla).
3. k6 cumple: p95 de lecturas < 200 ms, p95 de `POST /pedidos` < 500 ms, 50 de 50 pedidos creados y 0 respuestas 5xx, en la mediana de 3 corridas.
4. `pnpm test:rendimiento` en verde (N+1, compresión, caché, tiempos límite, cabeceras).
5. En Jaeger se ven las 4 trazas de §5.8 con sus tramos, y el `traceId` de un error se encuentra.
6. `GET /admin/metricas-web/resumen?dias=7` devuelve el p75 por app, ruta y métrica con al menos 30 muestras, y las rutas llegan normalizadas.
7. `perf:latencia-bd` da p50 < 2 ms en el entorno de despliegue (o queda anotado como pendiente de P3).
8. `PERF_BASELINE.md` existe con la ficha, la línea base, la tabla de los 31 puntos (copiada de §8.1 con su evidencia), las mejoras aplicadas con antes y después, y lo descartado con su motivo.
9. Cada índice o cambio agregado por esta spec tiene su commit, su plan antes y después, y su fila en la SPEC 03 §6.
10. `pnpm verificar` en verde; ninguna dependencia nueva en `package.json`.

## 13 · Supuestos y pendientes

- **Decisión**: k6 en Docker (`grafana/k6:0.54.0`) en lugar de autocannon. No es una dependencia del proyecto, así que no requiere aprobación del dueño. Si el dueño prefiere todo en Node, la alternativa es `autocannon` como devDependency **a aprobar**, con un orquestador propio para los escenarios.
- **Decisión**: los planes se capturan con `auto_explain` sobre las consultas reales de Prisma, no con SQL copiado a mano (que se desactualiza).
- **Decisión**: el contador de consultas cuenta operaciones de Prisma (`$allOperations`), no sentencias SQL; con `relationJoins` cada operación es una sentencia salvo las escrituras anidadas.
- **Decisión**: `POST /metricas-web` acepta lo que ya envían las webs (`nombre` ≤ 32, `valor` ≥ 0, `calificacion` opcional, `id` ≤ 128, `ruta` ≤ 512 normalizada). Está en la SPEC 02 §6.10.
- **Decisión**: la respuesta de `GET /admin/metricas-web/resumen` se fija aquí (§5.9) porque la SPEC 02 no la define. Ninguna web la consume todavía; se lee con `curl` o Swagger.
- **Supuesto**: los nombres de rutas, campos multipart (`datos`, `comprobante`) y conteos de consultas de las SPEC 13–16 coinciden con §5.2–§5.4; si difieren, se ajusta esta spec y no aquellas.
- El `statement_timeout` (código `57014`) se traduce a 503 `SERVICIO_NO_DISPONIBLE` en el filtro de la SPEC 02 §6.4.
- **Pendiente (P3)**: región real, balanceador, número de instancias y pooler. Al decidirlos se repiten §5.3 y §5.10 en ese entorno.
- **Decidido**: retención en `limpieza.diaria` (SPEC 02 §6.8 y SPEC 21 §12.2), en lotes de 5 000:
  - `eventos_outbox` procesados y `eventos_procesados`: 30 días;
  - `metricas_web`: 90 días;
  - `limites_frecuencia`: al vencer.

  Con 200 000 filas el publicador sigue usando su índice, y la medición de §5 lo confirma.
- **Decidido**: tiempo límite del interceptor en 9 s (SPEC 02 §6.4); la carga solo lo confirma.
