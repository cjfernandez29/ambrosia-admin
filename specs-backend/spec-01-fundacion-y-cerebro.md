# SPEC 01 · Fundación del backend y cerebro

> Estado: **pendiente** · Depende de: nada · Repositorio: `ambrosia-backend` (nuevo, carpeta hermana de `ambrosia-frontend` y `ambrosia-admin`)
> Las specs se ejecutan en orden, de la 01 a la 21. Ninguna adelanta trabajo de otra. Las decisiones transversales R1–R20 de la SPEC 00 (`spec-00-reconciliacion.md`) mandan sobre todas.

## 1 · Objetivo

Dejar creado el repositorio `ambrosia-backend` con NestJS + Fastify, TypeScript estricto, arquitectura hexagonal por módulo, Prisma sobre PostgreSQL, lint con fronteras entre capas, pruebas, Docker y CI. También quedan escritos su `CEREBRO.md` y su `CLAUDE.md`, que son la fuente de verdad de todo el backend.

Al terminar esta spec, `GET /api/v1/salud` responde `200` y `pnpm verificar` pasa en verde.

## 2 · Alcance

**Entra**
- Creación del repositorio.
- `CEREBRO.md` y `CLAUDE.md` con el texto de §4 y §5.
- Stack y estructura de carpetas.
- Variables de entorno validadas.
- `docker-compose.yml` para desarrollo.
- `Dockerfile`, CI, ESLint con fronteras, Prettier, Jest y endpoint de salud.

**No entra**
- Piezas compartidas: SPEC 02.
- Esquema de base de datos: SPEC 03.
- Cualquier módulo de negocio: SPEC 04 en adelante.

## 3 · Ubicación y nombres

```
Cristhian/
  ambrosia-frontend/
  ambrosia-admin/
    specs-backend/
      spec-01-fundacion-y-cerebro.md … spec-21-pruebas-y-cierre.md
  ambrosia-backend/
```

- Gestor de paquetes: **pnpm**, siempre. Nunca npm ni yarn.
- Node **22 LTS**. Se fija en `.nvmrc` y en `"engines"` del `package.json`.
- Git: rama `main`. Se hace un commit por spec con el mensaje `SPEC NN: <título>`, solo cuando el dueño lo pida.

## 4 · Contenido de `ambrosia-backend/CEREBRO.md`

Se crea el archivo con este contenido. Si una spec posterior cambia una decisión, el cambio se escribe primero en el cerebro.

````markdown
# CEREBRO DEL BACKEND DE AMBROSÍA — v1.0

> Fuente de verdad del backend único que usan la web del cliente (`ambrosia-frontend`) y la web del equipo (`ambrosia-admin`). Toda persona o IA que escriba código aquí lo lee completo antes de empezar. Si una petición choca con este documento, se señala el conflicto antes de actuar.

## 0 · Ambrosía en una frase

Restaurante de almuerzos en Chiclayo que vende un solo plato por pedido, servido en la porción exacta que necesita cada cliente según su gasto calórico del día. El cliente entra con Google, completa su perfil, el asistente calcula su plan, hace su Control Diario Calórico y pide antes de la hora límite. El equipo (administrador, cocinero y repartidor) confirma el pago, cocina, asigna y entrega.

## 1 · Cómo se trabaja

1. Lee este archivo y la spec del día (`ambrosia-admin/specs-backend/spec-NN-*.md`).
2. Implementa por incrementos verificables: un módulo con sus pruebas, que compile y pase lint, antes de pasar al siguiente.
3. Toda decisión nueva se escribe aquí (§14) antes de programarla.
4. Al cerrar una spec: `pnpm verificar` en verde, Swagger actualizado y el estado escrito en `CLAUDE.md`.

## 2 · Decisiones confirmadas

| Tema | Decisión |
|---|---|
| Framework | NestJS 11 + TypeScript `strict` |
| HTTP | Fastify (`@nestjs/platform-fastify`) |
| Base de datos | PostgreSQL 16 + Prisma 6 |
| Arquitectura | Monolito modular hexagonal: `domain`, `application`, `infrastructure` por módulo |
| Comunicación entre módulos | Eventos de dominio con patrón outbox (tabla `eventos_outbox`) y puertos públicos en `application/public/`: de lectura (`Consulta*`) o de comando (`Comandos*`, `Revocador*`, `Cuentas*`) que aceptan el `ContextoTransaccion` del llamador. Tabla única en la SPEC 02 §5.1 |
| Integración con las webs | Mismo origen: cada web sirve `/api/v1/*` desde su propio origen con `rewrites` de `next.config.ts` hacia `URL_BACKEND` (variable de servidor de la web). Las cookies `__Host-at`, `__Host-rt` y `csrf_token` son del origen de la web, `src/proxy.ts` ve la cookie y el JavaScript de la web lee `csrf_token`. `NEXT_PUBLIC_URL_API` = `/api/v1` (ruta relativa). CORS queda solo como defensa y `connect-src 'self'` basta en la CSP |
| Desarrollo local | Web del cliente en `http://localhost:3004` y admin en `http://127.0.0.1:3005` (hosts distintos para que no compartan cookies). Las dos apuntan con `rewrites` a `http://localhost:4000`. `localhost` y `127.0.0.1` son contextos seguros, así que las cookies `__Host-`/`Secure` funcionan en http local |
| Tenancy | Un solo restaurante |
| Clientes de la API | Web del cliente (Next.js) y web del equipo (Next.js), las dos en navegador |
| Autenticación del cliente | Google Identity Services: el backend verifica el ID token |
| Autenticación del equipo | Correo + contraseña (Argon2id). Sin registro abierto: el administrador crea usuarios |
| Sesión | JWT de acceso (EdDSA, 15 min) en cookie `__Host-at` + refresh opaco rotativo (hash SHA-256) en cookie `__Host-rt`, con detección de reuso por familia. Las dos cookies son `HttpOnly; Secure; SameSite=Strict; Path=/` |
| CSRF | Doble envío: cookie legible `csrf_token` + cabecera `X-CSRF-Token` en todo `POST`, `PUT`, `PATCH` y `DELETE`, y además verificación de `Origin` |
| Autorización | Roles fijos `cliente`, `administrador`, `cocinero`, `repartidor`. Se niega por defecto |
| Datos personales | Ley N.° 29733 (Perú) y su reglamento. Teléfono y datos de salud protegidos |
| Auditoría | `eventos_seguridad` (solo se inserta) y `auditoria` (quién cambió qué) |
| Archivos | Puerto `AlmacenArchivos`: disco local en desarrollo y servidor de imágenes por variable de entorno |
| Correo | Puerto `ServicioCorreo`: SMTP (Mailpit en desarrollo) |
| Caché y colas | Sin Redis. Caché en memoria por instancia con TTL e invalidación por evento. Colas con `pg-boss` sobre Postgres |
| Tiempo real | Sondeo de 15 s desde las webs. Sin WebSocket en v1 |
| API | REST con prefijo `/api/v1` |
| Documentación | OpenAPI/Swagger en `/api/docs`, deshabilitado en producción |
| Errores | `application/problem+json` (RFC 9457) con los campos que ya leen las webs: `estado`, `codigo`, `mensaje`, `campos` |
| Paginación | `?pagina=&tamano=` (`tamano` 1–50, 10 por defecto) → `{ items, total, pagina, tamano }` |
| Idioma | Código, tablas, archivos de negocio y mensajes en español. Carpetas y sufijos técnicos en inglés |
| Pruebas | Jest: unitarias (≥ 90 % en `domain` y `application`), integración con Testcontainers (Postgres) y e2e con Supertest |
| Calidad | ESLint (flat) + Prettier + `eslint-plugin-boundaries`. **Sin comentarios en el código** |
| Gestor | pnpm |

## 3 · Arquitectura hexagonal

### 3.1 Regla de dependencias

```
infrastructure  ──►  application  ──►  domain
```

- `domain` no importa nada de `application`, `infrastructure`, `@nestjs/*`, `@prisma/client`, `class-validator`, `class-transformer` ni librerías de E/S. Solo TypeScript y `src/shared/domain`.
- `application` importa `domain`, `src/shared/domain` y `src/shared/application`. Define puertos (interfaces + `Symbol`) para todo lo externo. Los casos de uso son clases puras sin decoradores, registradas con `useFactory`.
- `infrastructure` implementa los puertos (adaptadores de salida) y expone los casos de uso (controladores HTTP, trabajos de cola, consumidores de eventos).
- Un módulo nunca importa archivos internos de otro módulo. Se comunica por eventos (outbox) o por un puerto público en `<modulo>/application/public/`.
- Los puertos públicos son de dos tipos:
  - **Lectura** (`Consulta*`, más `ServicioPorcion` y `CalculadoraNutricional`): no escriben. Aceptan `tx?` cuando el llamador necesita leer dentro de su transacción.
  - **Comando** (`Comandos*`, `Revocador*`, `Cuentas*`, `RecepcionImagenes`): escriben de forma idempotente y aceptan el `ContextoTransaccion` del llamador, para que todo se confirme o se revierta junto.
- La lista completa de puertos públicos, con sus métodos y quién los usa, vive en la SPEC 02 §5.1. Un puerto o método nuevo se agrega primero allí.

### 3.2 Estructura

```
src/
  main.ts
  app.module.ts
  config/
    env.schema.ts
    config.module.ts
  shared/
    domain/
    application/
      ports/
    infrastructure/
      prisma/
      outbox/
      queue/
      cache/
      http/
        filters/
        guards/
        decorators/
        interceptors/
        pipes/
      logging/
      security/
      telemetry/
  modules/
    <modulo>/
      domain/
        entities/
        value-objects/
        events/
        errors/
        repositories/
        services/
      application/
        use-cases/
        ports/
        dto/
        public/
        event-handlers/
      infrastructure/
        persistence/
        http/
          dto/
        jobs/
        adapters/
        <modulo>.module.ts
prisma/
  schema.prisma
  migrations/
  seed/
test/
  integration/
  e2e/
  fixtures/
```

### 3.3 Módulos

| Módulo | Responsabilidad | Spec |
|---|---|---|
| `salud` | `GET /salud` | 01 |
| `metricas` | `POST /metricas-web` (Web Vitals) | 02 |
| `archivos` | Subida, validación y URL de imágenes | 02 |
| `auditoria` | `eventos_seguridad` y `auditoria` | 02 |
| `autenticacion` | Tokens, sesiones, refresh, CSRF, `/admin/sesion`, `/sesion/google`, contraseña propia | 04 · 05 |
| `equipo` | Usuarios del equipo y repartidores | 06 |
| `configuracion` | Horario, franjas, zonas, puntos de recojo, métodos de pago, proveedor, feriados | 07 |
| `catalogo` | Categorías, platos, foto, menú del día, menú del cliente y porción | 08 · 12 |
| `clientes` | Cuenta del cliente, perfil, consentimientos, dirección, geocodificación y vista de clientes del admin | 05 · 09 · 16 |
| `nutricion` | Fórmulas, medidas, objetivo, plan calórico, control diario y ejercicios | 10 |
| `asistente` | Motor de conversaciones y flujos `PLAN_CALORICO` y `CONTROL_DIARIO` | 11 |
| `pedidos` | Creación, estados, cocina, producción, entregas, dashboard y contadores | 13 · 15 |
| `pagos` | Comprobantes, confirmación y rechazo | 13 · 14 |
| `notificaciones` | Notificaciones del cliente | 13 |
| `reclamaciones` | Libro de Reclamaciones | 17 |

### 3.4 Reglas por capa

**Domain**
- Entidades y agregados con constructor privado, `static crear()` (valida invariantes y registra eventos) y `static restaurar()` (rehidrata sin validar).
- Objetos de valor inmutables que validan al crearse (`Correo`, `Telefono`, `Centimos`, `DiaLima`, `CodigoPedido`…).
- Sin setters públicos: los cambios de estado son métodos con nombre de negocio (`confirmarPago`, `empezarCocina`).
- Errores tipados que extienden `ErrorDominio` con un `codigo` estable (`TRANSICION_INVALIDA`, `PEDIDO_YA_EXISTE`…).
- Las fórmulas (IMC, GER, porción…) son funciones puras en `domain/services/`.

**Application**
- Un caso de uso es una clase con un solo método `ejecutar(entrada)`.
- Orquesta en este orden: carga con el repositorio, llama al dominio, persiste y guarda los eventos en el outbox, todo en una transacción con `UnidadDeTrabajo`.
- Recibe el actor (`{ id, rol }`) y verifica la propiedad del recurso (anti-IDOR).
- Devuelve objetos planos de salida, nunca entidades ni modelos Prisma.

**Infrastructure**
- Controladores delgados: validan el DTO, sacan el actor, llaman al caso de uso y pasan el resultado al presentador.
- Repositorios Prisma con mapeador explícito y `select` con solo las columnas que pide el DTO.
- El filtro global traduce `ErrorDominio` a Problem Details.

### 3.5 Nombres

| Elemento | Regla | Ejemplo |
|---|---|---|
| Carpetas técnicas | inglés | `domain/`, `use-cases/`, `persistence/` |
| Archivos | nombre de negocio en español + sufijo técnico en inglés, kebab-case | `crear-pedido.use-case.ts`, `pedido.entity.ts`, `codigo-pedido.vo.ts`, `prisma-pedidos.repository.ts`, `pedidos.controller.ts`, `pedido-creado.event.ts`, `pedidos-admin.presenter.ts` |
| Clases | PascalCase en español | `CrearPedidoUseCase`, `Pedido`, `PrismaPedidosRepository` |
| Tokens de inyección | `UPPER_SNAKE_CASE` como `Symbol` | `REPOSITORIO_PEDIDOS` |
| Tablas | `snake_case` plural en español | `pedidos`, `usuarios_equipo` |
| JSON de la API | `camelCase` en español | `totalCentimos` |
| Excepción | `medidas` y `asistente` conservan `snake_case` heredado de Metabolica | `session_id`, `peso_kg` |
| Mensajes | español amable, centralizados en `shared/infrastructure/http/mensajes.es.ts` por `codigo` | — |

## 4 · Convenciones de datos

- **IDs públicos**: UUID v7 en minúsculas. Cumplen el patrón de las webs `^[a-z0-9-]{1,64}$`. Excepción: los catálogos fijos usan un slug como id (`sedentario`, `correr-moderado`, `plato`, `yape`).
- **Dinero**: céntimos enteros (PEN). Cálculos con enteros; nunca `float` en la base (`integer`).
- **Calorías y gramos**: enteros en la API. Decimales solo donde la spec lo pide (`numeric(10,2)` en objetivos, `numeric(4,1)` en macros por 100, `numeric(7,1)` en el IMC).
- **Fechas**: `timestamptz` en UTC. La API envía ISO 8601 con zona.
- **Días de negocio**: `date` y `YYYY-MM-DD` en `America/Lima`, calculados con el puerto `Reloj`. Nunca con la hora del sistema operativo.
- **Horas**: `HH:mm` de 24 h.
- **Textos libres**: sin `<`, `>` ni caracteres de control.
- **Códigos visibles**: pedido `AM-NNNN` (secuencia de Postgres, empieza en 1024) · plato `PLA001` · reclamación `RC-AAAA-NNNNNN` (correlativo por año).

## 5 · Roles y permisos

| Rol | Cómo entra | Rutas de la API |
|---|---|---|
| `cliente` | Google | `/sesion`, `/me/**`, `/menu/**`, `/pedidos`, `/chat/**`, `/catalogo/ejercicios`, `/pagos/datos`, `/geo/direccion` |
| `administrador` | correo + contraseña | todo `/admin/**` |
| `cocinero` | correo + contraseña | `/admin/sesion`, `/admin/me/**`, `/admin/cocina/**`, `/admin/produccion`, `/admin/contadores` |
| `repartidor` | correo + contraseña | `/admin/sesion`, `/admin/me/**`, `/admin/mis-entregas/**`, `/admin/contadores` |
| público | — | `/salud`, `/auth/refresh`, `/config/entrega`, `/config/proveedor`, `/reclamaciones`, `/metricas-web` |

- `GuardJwt` y `GuardRoles` son globales. Toda ruta exige sesión salvo `@Publica()`.
- `@Roles(...)` en cada controlador. La propiedad del recurso se verifica en el caso de uso: un pedido ajeno responde 404, nunca 403.
- Orden de las revisiones en cada endpoint: sesión (401) → rol (403) → validación (422) → reglas (404 / 409 / 422).

## 6 · Errores

Cuerpo de todo error (`Content-Type: application/problem+json`):

```json
{
  "type": "https://ambrosia.pe/errores/pedido-ya-existe",
  "title": "Ya tienes un pedido para hoy",
  "status": 409,
  "estado": 409,
  "codigo": "PEDIDO_YA_EXISTE",
  "mensaje": "Ya tienes un pedido para hoy.",
  "campos": {},
  "instance": "/api/v1/pedidos",
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736"
}
```

| `codigo` | HTTP | Cuándo |
|---|---|---|
| `NO_AUTENTICADO` | 401 | Sin sesión, sesión vencida o usuario desactivado. Es el único 401 que hace que las webs cierren sesión |
| `TOKEN_VENCIDO` | 401 | Access vencido con refresh posible: la web llama a `/auth/refresh` y repite la petición |
| `CREDENCIALES_INVALIDAS` | 401 | Solo en `POST /admin/sesion` (correo o contraseña) y `POST /sesion/google` (ID token de Google inválido) |
| `SIN_PERMISO` | 403 | Rol sin permiso |
| `USUARIO_INACTIVO` | 403 | Solo en `POST /admin/sesion` |
| `CSRF_INVALIDO` | 403 | Falta o no coincide `X-CSRF-Token`, u `Origin` no permitido |
| `NO_ENCONTRADO` | 404 | Recurso inexistente o ajeno |
| `CONFLICTO` | 409 | Estado que ya cambió, duplicados |
| `TRANSICION_INVALIDA` | 409 | Cambio de estado de pedido no permitido |
| `PEDIDO_YA_EXISTE` | 409 | Segundo pedido del día |
| `VALIDACION` | 422 | Entrada inválida. `campos` lleva `ruta.del.campo → mensaje` (o `_raiz`) |
| `REGLA_NEGOCIO` | 422 | Entrada válida que rompe una regla |
| `PEDIDOS_CERRADOS` | 422 | Fuera del horario de pedidos |
| `ARCHIVO_INVALIDO` | 422 | Tipo por firma o tamaño no permitido |
| `DEMASIADOS_INTENTOS` | 429 | Bloqueo o límite de frecuencia. `campos.reintentarEn` con fecha ISO |
| `INTERNO` | 500 | Error inesperado. Nunca envía la traza |
| `SERVICIO_NO_DISPONIBLE` | 503 | Google no responde, `statement_timeout` de Postgres (código `57014`) o la petición pasa el tiempo límite de 9 s. Nominatim tiene plan B (SPEC 09) y responde 200 sin dirección |

## 7 · Seguridad (lista obligatoria)

- `@fastify/helmet`; CORS con lista explícita (`CORS_ORIGENES`, los orígenes de las dos webs) y `credentials: true`. Con los `rewrites` las peticiones llegan desde el origen de la web, así que CORS es solo una defensa más; `GuardCsrf` sigue verificando `Origin`.
- `ValidationPipe` global con `whitelist`, `forbidNonWhitelisted`, `transform` y `forbidUnknownValues`. Los errores se traducen a 422 `VALIDACION` con `campos`.
- Límite de cuerpo: 1 MB en JSON. Multipart según `ARCHIVOS_MAX_MB` (5).
- `@nestjs/throttler`: 100 por minuto por IP en general; 5 por minuto en `/admin/sesion`, `/sesion/google` y `/auth/refresh`; 30 por minuto en `/geo/direccion`; 5 por hora en `/reclamaciones`.
- IP real: `trustProxy` con la lista `PROXIES_CONFIABLES` (los servidores de las webs que reenvían con `rewrites`). `X-Forwarded-For` solo se acepta si la conexión viene de esa lista. El throttle usa la IP real.
- Anti-IDOR en cada caso de uso.
- Prisma: nunca `$queryRawUnsafe`; solo `$queryRaw` con plantilla etiquetada.
- Pino con `redact` de `contrasena`, `token`, `authorization`, `cookie`, `telefono`, `numeroDocumento`, `credencialGoogle` y `correo` (enmascarado).
- Archivos: tipo por firma (`file-type`), tamaño máximo, nombre generado por el servidor y re-codificación con `sharp` (quita EXIF). Las capturas de pago se sirven por URL firmada de corta duración, con `Content-Disposition` y `nosniff`.
- APIs externas (Google, Nominatim): tiempo límite, validación de la respuesta y sin seguir redirecciones a hosts no permitidos.
- `pnpm audit` en CI. Versiones fijadas en el lockfile.
- Docker: multi-stage, `node:22-slim`, usuario no root y sin secretos en la imagen.
- Variables de entorno validadas con Zod al arrancar: si falta una obligatoria, la app no inicia.

### 7.1 Ley N.° 29733

- Teléfono del cliente y número de documento de las reclamaciones cifrados con AES-256-GCM (`PII_CLAVE_CIFRADO`). Además se guarda un HMAC (`*_hash`, `PII_CLAVE_HASH`) para búsquedas exactas.
- Consentimientos inmutables: cada aceptación es una fila nueva con versión, tipos, fecha, IP y agente de usuario.
- Datos de salud (medidas, plan, control): solo el propio cliente y el administrador. Cada lectura de ficha en el admin se audita.
- Minimización: nada de PII en logs ni en el payload de eventos del outbox (solo ids).
- Supresión: anonimización lógica cuando hay obligación de conservar pedidos o reclamaciones.

## 8 · Rendimiento (guía de 31 mejoras, capas API, base de datos y backend)

| # | Mejora | Cómo se aplica |
|---|---|---|
| 03 | Sin llamadas duplicadas | DTOs que traen todo lo que la pantalla necesita (`ResumenDiaDto.contadores`) |
| 05 | Paginación | Toda lista que crece se pagina en el servidor (`tamano` ≤ 50) |
| 07 | Colas | `pg-boss` para correos, notificaciones y re-codificación de imágenes. Ninguna petición espera una tarea > 1 s |
| 08 | Sin N+1 | `include`/`select` anidado o `IN (...)`. Prueba de integración que cuenta consultas en las listas |
| 09 | Compresión | `@fastify/compress` (Brotli o gzip) para JSON > 1 KB |
| 10 | Caché | En memoria con TTL e invalidación por evento: configuración, menú del día, proveedor, feriados, factores y ejercicios. Sin Redis |
| 12 | Timeouts | Google 5 s, Nominatim 4 s, consultas Prisma 5 s (`statement_timeout`) y 9 s por petición (60 s en multipart; las webs cortan a 10 s y 15 s). Plan B ante fallo; sin plan B, 503 `SERVICIO_NO_DISPONIBLE` |
| 13 | Streaming IA | No aplica: el asistente responde reglas, no un LLM |
| 16 | Paralelo | `Promise.all` en lecturas independientes (dashboard, ficha de cliente) |
| 17 | Índices | Cada índice de la SPEC 03 nombra la consulta que lo usa y se comprueba con `EXPLAIN ANALYZE` |
| 18 | Trazas | OpenTelemetry (HTTP, Prisma, pg-boss) con exportador OTLP; log de peticiones lentas (> 500 ms) |
| 19 | Misma región | API y Postgres en la misma región. Se anota en el despliegue |
| 24 | Columnas necesarias | `select` explícito; nunca leer capturas ni historiales en listas |
| 25 | Pool | `connection_limit=10` por instancia en `DATABASE_URL`. Con pooler, `pgbouncer=true` |
| 28 | Varias instancias | App sin estado (sesión en cookie); caché en memoria aceptada; `pg-boss` coordina los trabajos |
| 30 | Métricas reales | `POST /metricas-web` guarda Web Vitals de las dos webs |

Regla de la guía: primero se mide, luego se cambia y después se vuelve a medir. Nada se agrega "por si acaso".

## 9 · Variables de entorno

Ver `.env.example`. En producción las inyecta el host; nunca se suben secretos al repositorio, a la imagen ni a los logs.

- `COOKIE_SECRETO` (backend): firma la cookie `csrf_token`.
- `PROXIES_CONFIABLES` (backend): direcciones desde las que se acepta `X-Forwarded-For`.
- `PERF_CONTAR_CONSULTAS` (backend): activa la cabecera `X-Consultas-Bd` (SPEC 18). Nunca `true` en producción.
- `URL_BACKEND` (las dos webs, variable de servidor, nunca `NEXT_PUBLIC_*`): destino de los `rewrites` de `/api/v1/*`. En desarrollo `http://localhost:4000`.

## 10 · Pruebas

- **Unitarias** (`*.spec.ts` junto al archivo): objetos de valor, entidades, fórmulas y casos de uso con fakes en memoria de los puertos. Sin Nest ni BD.
- **Integración** (`test/integration`): repositorios Prisma, outbox y colas contra Postgres real con Testcontainers.
- **E2E** (`test/e2e`): cada endpoint con sus roles, IDOR, CSRF y los recorridos completos.
- Los números de referencia del cliente demo (Carlos) son pruebas obligatorias de `nutricion` y `catalogo`.
- Cada error corregido llega con una prueba que lo reproduce.

## 11 · Definición de terminado (por spec)

- `pnpm typecheck`, `pnpm lint` y `pnpm test` en verde (`pnpm verificar`).
- Pruebas de integración y e2e del módulo en verde (`pnpm test:integracion`, `pnpm test:e2e`).
- Cobertura ≥ 90 % en `domain` y `application` del módulo.
- Swagger refleja los endpoints nuevos.
- Sin `any`, sin `console.log` y **sin comentarios**.
- Lista de seguridad (§7) revisada para lo tocado.
- Índices nuevos con su `EXPLAIN ANALYZE` anotado en la spec.
- Estado actualizado en `CLAUDE.md`.

## 12 · Datos de demostración (solo desarrollo)

`pnpm db:semilla` carga los mismos datos que usaban los servidores mock de las dos webs:

- **Equipo** (contraseña `Ambrosia-Demo-2026`): Ana Castillo (administrador), Luis Mendoza (cocinero), Pedro Silva, Jorge Ruiz y Hugo Vega (repartidores).
- **Configuración**: 5 franjas, 3 zonas de Chiclayo, 1 punto de recojo activo, Yape, Plin y transferencia.
- **Catálogo**: 13 platos `PLA001…` y el menú de hoy.
- **Clientes**: Carlos Ramírez (del mock de la web del cliente), los 11 del mock del admin, 3 nuevos y Ana Sin Plan.
- **Pedidos**: los 15 de hoy en las 7 etapas del admin y el historial de cada cliente.
- El detalle exacto está en la SPEC 03 §7.2. `SEMILLA_DEMO` y `SEMILLA_HOY` controlan cuándo y para qué día corre.

En producción no se ejecuta: el primer administrador se crea con `pnpm admin:crear --correo <correo> --nombre <nombre>`.

## 13 · Pendientes (se resuelven por variable de entorno, sin tocar código)

| # | Tema | Valor por defecto |
|---|---|---|
| P1 | Servidor de imágenes real | `ARCHIVOS_DRIVER=local` |
| P2 | Proveedor de correo real | SMTP con Mailpit |
| P3 | Plataforma de despliegue, proxy, TLS e instancias | Dockerfile + CI genérico |
| P4 | Datos reales | Cuentas de pago, RUC, local, zonas y teléfono: se cargan desde el admin |
| P5 | Revisión legal | Los textos los revisa un abogado antes de producción |
| P6 | Copias de seguridad y RPO/RTO | Se definen con infraestructura |

## 14 · Registro de decisiones

| Fecha | Decisión |
|---|---|
| 2026-11-27 | Base: decisiones de §2 |
| 2026-11-27 | Sin ingredientes ni alérgenos en el catálogo. Las alergias del perfil viajan como nota para cocina |
| 2026-11-27 | Porción fija del admin manda (ensaladas); bebida por defecto 250 ml configurable |
| 2026-11-27 | Teléfono del cliente obligatorio en "Completa tu perfil", cifrado |
| 2026-11-27 | Configuración ampliada: zona con caja lat/lng, punto de recojo con lat/lng, método de pago con tipo y datos; hora límite = `horaFin`; franja "Inmediata" opcional |
| 2026-11-27 | `pago.metodo` = `{ id, nombre }` en las dos webs |
| 2026-11-27 | Comentarios del cliente en el admin = notas de sus pedidos |
| 2026-11-27 | Suscripciones fuera de alcance |
| 2026-11-27 | Mismo origen: cada web hace `rewrites` de `/api/v1/*` hacia `URL_BACKEND`; `NEXT_PUBLIC_URL_API = /api/v1`; CORS solo como defensa; `connect-src 'self'` |
| 2026-11-27 | Desarrollo: cliente en `http://localhost:3004`, admin en `http://127.0.0.1:3005`, API en `http://localhost:4000` |
| 2026-11-27 | `sendBeacon` de métricas con `Blob` `text/plain;charset=UTF-8` a `/api/v1/metricas-web` (mismo origen). El backend acepta `nombre` ≤ 32, `valor` ≥ 0, `id` ≤ 128, `calificacion` opcional y `ruta` ≤ 512 normalizada en el servidor |
| 2026-11-27 | Las dos webs resuelven `TOKEN_VENCIDO` con un solo `POST /auth/refresh` compartido (promesa única) y repiten la petición una vez; si el refresh falla, es `NO_AUTENTICADO`. También conocen `SERVICIO_NO_DISPONIBLE` |
| 2026-11-27 | Puertos públicos de lectura (`Consulta*`) o de comando (`Comandos*`, `Revocador*`, `Cuentas*`, `RecepcionImagenes`) con el `ContextoTransaccion` del llamador. Tabla única en la SPEC 02 §5.1 |
| 2026-11-27 | `UnidadDeTrabajo` anidada con `AsyncLocalStorage`: si ya hay una transacción activa, se reutiliza |
| 2026-11-27 | `CREDENCIALES_INVALIDAS` también en `POST /sesion/google`. Código nuevo `SERVICIO_NO_DISPONIBLE` (503) |
| 2026-11-27 | Tiempo límite por petición de 9 s; 60 s en las rutas multipart |
| 2026-11-27 | IP real con `trustProxy` limitado a `PROXIES_CONFIABLES`; el throttle cuenta por esa IP |
| 2026-11-27 | Los `datos` de un evento del outbox admiten ids, códigos, números y texto corto no personal (motivo de rechazo ≤ 200) |
| 2026-11-27 | Multipart: `POST /pedidos` con `datos` + `comprobante`; `POST /reclamaciones` con `hoja` + `adjuntos` |
| 2026-11-27 | `platos.precio_centimos` es por 100 g/ml, o por porción si hay `porcionFija`. Los números de referencia de la porción son los de la SPEC 12 |
| 2026-11-27 | IMC en `Decimal(7,1)` |
| 2026-11-27 | Carlos de demo pesa 85 kg (entero) en la semilla y en las pruebas e2e |
| 2026-11-28 | Las decisiones R1–R20 viven en la SPEC 00 (`spec-00-reconciliacion.md`) y mandan sobre las demás specs |
| 2026-11-28 | Todo el esquema va en `0001_inicial` (SPEC 03), incluidas `sesiones.iniciada_en`, `imc Decimal(7,1)`, `reclamaciones.proveedor_*`, `limites_frecuencia`, `clientes.suprimido_en` y la respuesta de reclamaciones. Después solo van las migraciones de rendimiento (SPEC 18) |
| 2026-11-28 | Semilla demo por dominio: datos del cliente desde el mock de `ambrosia-frontend`, datos operativos desde el mock de `ambrosia-admin`, ids y configuración con el formato de las specs. Idempotente con `IDS_DEMO` fijos y `SEMILLA_HOY` |
| 2026-11-28 | Throttle compartido entre instancias en la tabla `limites_frecuencia` de Postgres (sin Redis ni dependencias nuevas); v1 corre con 2 o más instancias |
| 2026-11-28 | Cada módulo es dueño de sus tablas: `pagos` lee `pedidos` con `ConsultaPagosDePedidos` y escribe con `ComandosPedidos`; `autenticacion` usa `CredencialesEquipo` del módulo `equipo` |
| 2026-11-28 | Supresión de cuenta (ARCO) con `DELETE /me` (SPEC 09) y consulta y respuesta de reclamaciones en el admin (SPEC 17) entran en v1. Copias de seguridad y despliegue en la SPEC 21 §12 |
| 2026-11-28 | `statement_timeout` de 5 s también fuera de las transacciones: `ALTER DATABASE` en `0001_inicial` y `ALTER ROLE ambrosia_app` (SPEC 03 §5.1); `pool_timeout=10` en `DATABASE_URL` |
````

## 5 · Contenido de `ambrosia-backend/CLAUDE.md`

````markdown
# CLAUDE.md — ambrosia-backend

## Idioma

Responde siempre en español. El código de negocio va en español (clases, funciones, variables, tablas, archivos). Las carpetas y los sufijos técnicos van en inglés (`domain/`, `application/`, `infrastructure/`, `use-cases/`, `*.use-case.ts`, `*.controller.ts`, `*.repository.ts`). Detalle en `CEREBRO.md` §3.5.

## Comentarios

Nada de comentarios en el código (ni `//`, ni `/* */`, ni JSDoc), en todo el proyecto.

## Antes de cualquier cambio

1. Lee `CEREBRO.md`.
2. Lee la spec del día en `../ambrosia-admin/specs-backend/spec-NN-*.md`. Las specs se ejecutan en orden y ninguna adelanta trabajo de otra.
3. Si una decisión contradice el cerebro, se actualiza primero el cerebro.

## Estado del proyecto

SPEC 01 · Fundación **implementada** (<fecha>).

## Comandos (siempre pnpm)

```
pnpm install
pnpm dev
pnpm build
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integracion
pnpm test:e2e
pnpm test:cobertura
pnpm verificar
pnpm db:migrar
pnpm db:semilla
pnpm admin:crear --correo <correo> --nombre <nombre>
docker compose up -d
```

## Reglas no negociables

1. Hexagonal por módulo: `src/modules/<modulo>/{domain,application,infrastructure}`. La dependencia solo apunta hacia adentro.
2. Un módulo nunca importa archivos internos de otro: solo `application/public/` (puertos de lectura `Consulta*` o de comando con la `tx` del llamador, SPEC 02 §5.1) o eventos del outbox.
3. `domain/` es TypeScript puro: sin Nest, Prisma, class-validator ni E/S.
4. Casos de uso con un solo `ejecutar()`, registrados con `useFactory`, transacción con `UnidadDeTrabajo` y eventos al outbox.
5. Toda entrada se valida (DTO con class-validator); toda salida pasa por un presentador. Nunca se devuelve un modelo Prisma.
6. `select` explícito, sin N+1, paginación en listas que crecen.
7. Días de negocio con el puerto `Reloj` en `America/Lima`.
8. Dinero en céntimos enteros. Calorías y gramos enteros en la API.
9. Errores de dominio con `codigo` estable; el filtro los traduce a Problem Details.
10. Nada de PII en logs ni en eventos. Teléfono y documento cifrados.
11. Correos, notificaciones e imágenes van por cola (`pg-boss`), nunca dentro de la transacción.
12. Sin dependencias nuevas fuera de la lista de `CEREBRO.md` §2 y de la SPEC 01 §6 sin aprobación del dueño.
13. Cada pieza nueva llega con su prueba. Fakes en memoria para los casos de uso.
14. Sin comentarios.
````

## 6 · Stack y dependencias (lista cerrada)

| Paquete | Uso |
|---|---|
| `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-fastify`, `@nestjs/config`, `@nestjs/swagger`, `@nestjs/throttler`, `@nestjs/terminus`, `@nestjs/schedule` | Framework |
| `fastify`, `@fastify/helmet`, `@fastify/cookie`, `@fastify/compress`, `@fastify/multipart` | HTTP |
| `prisma`, `@prisma/client` | Base de datos |
| `pg-boss` | Colas sobre Postgres |
| `zod` | Validación de variables de entorno |
| `class-validator`, `class-transformer` | DTOs de entrada |
| `argon2` | Contraseñas |
| `jose` | JWT EdDSA |
| `google-auth-library` | Verificar el ID token de Google |
| `uuid` (v7) | IDs |
| `file-type`, `sharp` | Archivos e imágenes |
| `nodemailer` | SMTP |
| `nestjs-pino`, `pino`, `pino-http` | Logs |
| `@opentelemetry/sdk-node`, `@opentelemetry/auto-instrumentations-node`, `@opentelemetry/exporter-trace-otlp-http`, `@prisma/instrumentation` | Trazas |
| `date-fns`, `date-fns-tz` | Fechas en `America/Lima` |
| Dev: `typescript`, `@types/node`, `jest`, `ts-jest`, `@types/jest`, `supertest`, `@types/supertest`, `@testcontainers/postgresql`, `eslint`, `typescript-eslint`, `eslint-plugin-boundaries`, `eslint-config-prettier`, `prettier`, `tsx`, `@nestjs/cli`, `@nestjs/testing` | Herramientas |

Cada versión se fija con la última estable el día de la instalación y queda en `pnpm-lock.yaml`.

## 7 · Pasos

1. **Crear el repositorio**: `pnpm dlx @nestjs/cli new ambrosia-backend --package-manager pnpm --strict --skip-git`, luego `git init -b main`. Borrar `app.controller*` y `app.service*` de ejemplo.
2. **Fastify**: cambiar `@nestjs/platform-express` por `@nestjs/platform-fastify`. En `main.ts`:
   - `NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter({ trustProxy: env.PROXIES_CONFIABLES, bodyLimit: 1_048_576 }), { bufferLogs: true })`
   - `app.setGlobalPrefix("api/v1")`
   - `app.enableShutdownHooks()`
3. **TypeScript**: `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes` y alias `@/*` → `src/*`.
4. **Variables de entorno** en `src/config/env.schema.ts` con Zod. `ConfigModule.forRoot({ validate })` falla al arrancar si algo falta. Crear `.env.example` con todas las variables:

   ```dotenv
   NODE_ENV=development
   PUERTO=4000
   URL_API=http://localhost:4000
   CORS_ORIGENES=http://localhost:3004,http://127.0.0.1:3005
   PROXIES_CONFIABLES=127.0.0.1,::1
   DATABASE_URL=postgresql://ambrosia:ambrosia@localhost:5432/ambrosia?schema=public&connection_limit=10&pool_timeout=10
   DB_TIEMPO_LIMITE_MS=5000
   COOKIE_SECRETO=
   JWT_EMISOR=ambrosia-api
   JWT_AUDIENCIA=ambrosia-web
   JWT_CLAVE_PRIVADA=
   JWT_CLAVE_PUBLICA=
   JWT_ACCESO_SEGUNDOS=900
   REFRESH_CLIENTE_DIAS=30
   REFRESH_EQUIPO_HORAS=12
   GOOGLE_CLIENT_ID=
   PII_CLAVE_CIFRADO=
   PII_CLAVE_HASH=
   CORREO_HOST=localhost
   CORREO_PUERTO=1025
   CORREO_USUARIO=
   CORREO_CONTRASENA=
   CORREO_REMITENTE=Ambrosía <no-responder@ambrosia.pe>
   ARCHIVOS_DRIVER=local
   ARCHIVOS_DIRECTORIO=./almacen
   ARCHIVOS_MAX_MB=5
   ARCHIVOS_URL_PUBLICA=http://localhost:4000/api/v1/archivos
   ARCHIVOS_FIRMA_SEGUNDOS=300
   SERVIDOR_IMAGENES_URL=
   SERVIDOR_IMAGENES_TOKEN=
   GEOCODIFICACION_URL=https://nominatim.openstreetmap.org
   GEOCODIFICACION_AGENTE=ambrosia-backend
   OTEL_EXPORTER_OTLP_ENDPOINT=
   LOG_NIVEL=info
   THROTTLE_TTL_SEGUNDOS=60
   THROTTLE_LIMITE=100
   PERF_CONTAR_CONSULTAS=false
   ```

   Reglas de Zod:
   - `CORS_ORIGENES`: lista de URLs separadas por comas.
   - Claves JWT: PEM Ed25519. `pnpm claves:generar` las crea en desarrollo.
   - `PII_*`: 32 bytes en base64.
   - `COOKIE_SECRETO`: 32 bytes en base64 (SPEC 04 §6.2).
   - `PROXIES_CONFIABLES`: lista de IP o CIDR separadas por comas, obligatoria. En desarrollo `127.0.0.1,::1`; en producción, las direcciones de los servidores de las webs.
   - `PERF_CONTAR_CONSULTAS`: booleano, `false` por defecto; con `NODE_ENV=production` solo se acepta `false`.
   - `URL_BACKEND` no va aquí: es una variable de servidor de cada web (destino de sus `rewrites`).
   - En producción, `ARCHIVOS_DRIVER=servidor-imagenes` exige `SERVIDOR_IMAGENES_*`.
5. **Docker Compose** (`docker-compose.yml`, solo desarrollo):
   - `postgres:16-alpine` (usuario, clave y base `ambrosia`, volumen nombrado, `healthcheck` con `pg_isready`).
   - `axllent/mailpit` (SMTP 1025, web 8025).
   - `jaegertracing/all-in-one:1.62.0` con `profiles: ["trazas"]` (OTLP HTTP 4318, interfaz 16686). Solo arranca con `docker compose --profile trazas up -d jaeger` (SPEC 02 §6.5, SPEC 18 §5.8).
   - El perfil `perf` (`postgres-perf`) lo agrega la SPEC 18 §5.2.
6. **Salud**: módulo `salud` con `@nestjs/terminus`. `GET /api/v1/salud` es `@Publica()` y devuelve `{ estado: "ok", baseDatos: "ok" }` con un `SELECT 1` de tiempo límite 1 s. Si la base no responde, devuelve 503.
7. **Swagger** en `/api/docs`, solo si `NODE_ENV !== "production"`.
8. **ESLint flat** con `typescript-eslint` estricto, `eslint-config-prettier` y `eslint-plugin-boundaries`:
   - `domain` → solo `domain` del mismo módulo y `shared/domain`.
   - `application` → `domain`, `application` del mismo módulo, `shared/domain` y `shared/application`.
   - `infrastructure` → todo lo anterior + librerías externas.
   - `modules/<A>/**` nunca importa `modules/<B>/**`, salvo `modules/<B>/application/public/**`.
   - Única excepción, para el cableado de Nest: `modules/<A>/infrastructure/*.module.ts` puede importar `modules/<B>/infrastructure/*.module.ts` (por ejemplo `ClientesModule` importa `NutricionLecturaModule`). Ningún otro archivo de `infrastructure` puede importar el módulo Nest de otro módulo.
   - Los ciclos entre módulos Nest se rompen con un módulo de lectura que no importa a nadie (`NutricionLecturaModule`, `PedidosLecturaModule`, `EquipoCredencialesModule`). No se usa `forwardRef`: Nest falla al arrancar si hay un ciclo entre módulos, y la prueba e2e de salud (§11 de esta spec) lo detecta.
   - `no-restricted-imports` de `@nestjs/*`, `@prisma/client`, `class-validator` y `class-transformer` dentro de `domain` y `application`.
   - Regla de comentarios: `no-warning-comments` como error y una regla local `sin-comentarios` que falla ante cualquier comentario (`eslint-plugin-local` en `eslint/sin-comentarios.mjs`).
   - `no-console` como error. `@typescript-eslint/no-explicit-any` como error.
   - `perf/k6/**` queda fuera del lint del proyecto. Lo valida `k6 inspect` en la SPEC 18, porque usa los globales de k6 (`__ENV`, `open`).
9. **Jest** con tres proyectos:
   - `unit`: `src/**/*.spec.ts`.
   - `integration`: `test/integration/**/*.int-spec.ts`, con Testcontainers y migraciones aplicadas.
   - `e2e`: `test/e2e/**/*.e2e-spec.ts`, app real sobre Testcontainers.
   - Umbral de cobertura 90 % en `src/**/domain/**` y `src/**/application/**`.
10. **Scripts** de `package.json`:

    | Script | Comando |
    |---|---|
    | `dev` | `nest start --watch` |
    | `build` | `nest build` |
    | `start` | `node dist/main.js` |
    | `typecheck` | `tsc --noEmit` |
    | `lint` | `eslint .` |
    | `formatear` | `prettier --write .` |
    | `test` | `jest --selectProjects unit` |
    | `test:integracion` | `jest --selectProjects integration --runInBand` |
    | `test:e2e` | `jest --selectProjects e2e --runInBand` |
    | `test:cobertura` | `jest --selectProjects unit --coverage` |
    | `verificar` | `pnpm typecheck && pnpm lint && pnpm test` |
    | `db:migrar` | `prisma migrate dev` |
    | `db:desplegar` | `prisma migrate deploy` |
    | `db:semilla` | `tsx prisma/seed/index.ts` |
    | `admin:crear` | `tsx scripts/crear-administrador.ts` |
    | `claves:generar` | `tsx scripts/generar-claves.ts` |

11. **Dockerfile** multi-stage:
    - `deps`: `pnpm fetch`.
    - `build`: `pnpm install --offline`, `prisma generate` y `pnpm build`.
    - `runtime`: `node:22-slim`, `USER node`, solo `dist`, `node_modules` de producción y `prisma`; `CMD ["node","dist/main.js"]`; `HEALTHCHECK` contra `/api/v1/salud`.
    - `.dockerignore` con `.env*`, `almacen/`, `coverage/` y `node_modules/`.
12. **CI genérico** (`.github/workflows/ci.yml`, válido como referencia para otra plataforma):
    - `pnpm install --frozen-lockfile`
    - `pnpm audit --audit-level high`
    - `pnpm verificar`
    - `pnpm test:integracion`
    - `pnpm test:e2e`
    - `pnpm build`
    - `docker build`
    - Servicio Postgres 16 o Testcontainers.
13. **Git**: `.gitignore` con `node_modules`, `dist`, `.env`, `almacen`, `coverage` y `*.pem`. Escribir `README.md` con: requisitos, `docker compose up -d`, `pnpm install`, `pnpm claves:generar`, `pnpm db:migrar`, `pnpm db:semilla` y `pnpm dev`.

## 8 · Rendimiento

- Fastify (más rápido que Express).
- `bodyLimit` de 1 MB.
- Apagado ordenado: `enableShutdownHooks` cierra Prisma y pg-boss (SPEC 02).

## 9 · Seguridad

- Variables validadas al arrancar.
- `.env` fuera de git; `.env.example` sin secretos.
- Imagen Docker sin root y sin secretos.
- Swagger apagado en producción.

## 10 · Uso en las webs

Ninguno todavía. Las webs siguen con sus mocks hasta las SPEC 19 y 20.

## 11 · Pruebas

- `test/e2e/salud.e2e-spec.ts`: 200 con la base arriba; 503 si se detiene el contenedor.
- `src/config/env.schema.spec.ts`:
  - Falta `DATABASE_URL` → error.
  - Una clave PII de longitud distinta → error.
  - `CORS_ORIGENES` con algo que no es URL → error.
- Prueba de lint: un archivo de `domain` que importa `@nestjs/common` hace fallar `pnpm lint`. Se verifica en CI con una carpeta de ejemplo excluida del build.

## 12 · Criterios de aceptación

1. `docker compose up -d && pnpm dev` → `GET http://localhost:4000/api/v1/salud` = 200.
2. `pnpm verificar`, `pnpm test:e2e` y `pnpm build` en verde.
3. `/api/docs` visible en desarrollo y 404 con `NODE_ENV=production`.
4. Un comentario en cualquier `.ts` hace fallar `pnpm lint`.
5. `CEREBRO.md` y `CLAUDE.md` existen con el texto de §4 y §5.
6. `docker build .` produce una imagen que arranca como usuario no root.

## 13 · Supuestos

- Puerto local 4000 (el cliente usa `http://localhost:3004` y el admin `http://127.0.0.1:3005`).
- Los nombres técnicos de los sufijos (`use-case`, `controller`) siguen las convenciones de Nest para que el CLI y los lectores se orienten.
- Se elige Jest en lugar de Vitest porque lo pide el cerebro original del backend y es el estándar de Nest.
