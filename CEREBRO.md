# 🧠 EL CEREBRO DE AMBROSÍA ADMIN — v1.4

### Web de administración · Documento maestro · Noviembre 2026

> Léelo antes de cada decisión grande. Si algo de este documento cambia, se cambia aquí primero y luego en el código.
> Fuentes: canvas de diseño "Ambrosía · web de administración" (`https://claude.ai/artifact/4sGXa9Y9FN3DYiPeSWW7aX`), el proyecto base `../ambrosia-frontend` (su `CEREBRO.md` v1.7) y las respuestas del dueño del 21-nov-2026 (§12).
>
> **v1.4 (26-nov-2026):** SPEC 25 · Rendimiento. Se aprueban `babel-plugin-react-compiler` y `@next/bundle-analyzer` (devDependencies, §1); listas paginadas sin capturas, actualizaciones optimistas, esqueletos, navegación con CSS y medición de Web Vitals (§12.4). Puerto corregido a 3005.
>
> **v1.3 (21-nov-2026):** SPEC 06–19 implementadas. Decisiones técnicas en §12.3 (pedidos como núcleo, etapa calculada, vista previa de platos, contadores bajo `["pedidos"]`, `usuarios` depende de `autenticacion`).
>
> **v1.2 (21-nov-2026):** SPEC 03–05 implementadas. Decisiones técnicas en §12.2: la base del mock no guarda contraseñas, solo el 401 `NO_AUTENTICADO` cierra la sesión, el menú y las páginas derivan los roles de `PERMISOS_POR_ROL`.
>
> **v1.1 (21-nov-2026):** código `AM-NNNN` y estados de la web del cliente; el pago tiene estado propio y el admin muestra una etapa calculada (§12.1). Decisiones 17–20.
>
> **v1.0 (21-nov-2026):** proyecto creado a partir de `ambrosia-frontend`. 3 roles (uno por usuario), ingreso con correo y contraseña, 4 tamaños de pantalla (se agrega 2xl = 1536 px), mismo backend que la web del cliente, `BACKEND.md` como documento vivo para construir el backend.

---

## 0 · Ambrosía Admin en una frase

| Para quién  | La frase                                                                                                                                                    |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Equipo**  | "Pedidos, pagos y cocina en un solo lugar. Las porciones llegan calculadas en gramos desde la app: tú confirmas el pago y la cocina sirve el plato exacto." |
| **Negocio** | "El tablero interno del restaurante de almuerzos en Chiclayo: catálogo con calorías, menú del día, pagos manuales, cocina, reparto y clientes."             |

### El recorrido de un pedido

```
Cliente paga en la app (Yape / Plin / transferencia + captura)        estado = recibido · pago = por_confirmar
   └─▶ Pago por confirmar ── Administrador revisa monto y captura
          ├─▶ Pago rechazado (se avisa; el cliente reenvía la captura → vuelve a por confirmar)
          └─▶ Por preparar (pago = confirmado) ── Cocina: Empezar ──▶ en_cocina ── Marcar listo ──▶ Listo (+ etiqueta del táper)
                     recojo: estado = listo_para_recoger · delivery: sigue en_cocina con listoEnCocinaEn
                                                                                  └─▶ Asignar entregas (Administrador)
                                                                                         ├─▶ Entrega directa (recojo en local) ──▶ entregado
                                                                                         └─▶ Delivery: asigna repartidor ──▶ en_camino ── Repartidor marca ──▶ entregado
```

Reglas del producto que el código debe respetar:

1. **Un usuario = un rol.** Roles: `administrador`, `cocinero`, `repartidor`. El administrador es también la nutricionista y quien confirma los pagos (el rol "Cajero" del diseño no existe).
2. **El rol sale del usuario que inicia sesión** (correo + contraseña). La pantalla de ingreso no muestra roles ni accesos de demostración.
3. **Todos los pagos se confirman a mano** (sin efectivo y sin pasarela). Recién al confirmar, el pedido pasa a cocina.
4. **La cocina solo ve pedidos con pago confirmado** y no ve pagos ni ventas.
5. **Las porciones llegan calculadas en gramos** (las calcula el servidor según las kcal del almuerzo del cliente). La cocina sirve los gramos que indica cada tarjeta.
6. **Alergias siempre visibles** en cocina, etiqueta, detalle y reparto.
7. **El repartidor solo ve sus entregas.**
8. **Suscripciones está bloqueada** hasta que existan planes de suscripción.

---

## 1 · Stack (lista cerrada — nada nuevo sin aprobación)

Igual que `ambrosia-frontend`, sin mapas:

| Necesidad          | Elección                                                                                                          |
| ------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Gestor de paquetes | **pnpm** (`packageManager` fijado; `pnpm-lock.yaml` en git). Nunca `npm`/`yarn`.                                  |
| Framework          | **Next.js 16** (App Router). Server Components por defecto. Puerto de desarrollo **3005**.                        |
| Lenguaje           | **TypeScript 6** `strict`, `noUncheckedIndexedAccess`.                                                            |
| UI                 | **Material UI 9** (`@mui/material`, Emotion, `@mui/material-nextjs`). Sin Tailwind. Tema propio en `src/styles/`. |
| Íconos             | **Lucide React** (trazo 1.9).                                                                                     |
| Fuentes            | `next/font/google`: **Outfit** + **Nunito** (auto-alojadas).                                                      |
| Datos remotos      | **TanStack Query** (sondeo de 15 s donde llegan pedidos nuevos).                                                  |
| Estado de cliente  | **Zustand** (sesión para mostrar, filtros persistidos por pantalla si la spec lo pide).                           |
| Formularios        | **React Hook Form** + **Zod** (`@hookform/resolvers`).                                                            |
| Fechas             | **date-fns** (locale `es`) + **@date-fns/tz**. Zona `America/Lima`.                                               |
| Pruebas            | **Vitest** + coverage v8 + React Testing Library + user-event + jsdom.                                            |
| Calidad            | **ESLint 9** + **Prettier** + `eslint-config-prettier`, con fronteras entre capas y módulos.                      |
| Rendimiento        | **React Compiler** (`babel-plugin-react-compiler`, `reactCompiler: true`) y **@next/bundle-analyzer** (`pnpm analizar`). Solo devDependencies. |

Se quitaron `leaflet`, `react-leaflet` y `@types/leaflet` (el admin no usa mapas).

Scripts de terceros: no hay. Si alguno llega con su spec, se carga con `next/script` y `strategy="lazyOnload"`.

Fuera de alcance hasta tener su propia spec: backend real, impresora térmica directa, recuperar contraseña, notificaciones push, i18n, modo oscuro, Playwright.

---

## 2 · Arquitectura: Hexagonal por módulo

Idéntica a `ambrosia-frontend` (`CEREBRO.md` §2 de ese proyecto):

| Capa            | Carpeta            | Qué contiene                                                                                      | Puede importar                                                                                                              |
| --------------- | ------------------ | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Dominio         | `dominio/`         | Entidades, esquemas Zod, reglas puras, **puertos**. TS puro.                                      | `zod`, `dominio/`, `@/shared/utils`                                                                                         |
| Aplicación      | `aplicacion/`      | **Casos de uso** (uno por archivo). Reciben puertos por parámetro.                                | `dominio/`                                                                                                                  |
| Infraestructura | `infraestructura/` | Adaptadores `mocks/` (hoy) y `http/` (mañana), `mappers/`, `stores/`, fábrica mock/HTTP.          | `dominio/`, `@/api`, `@/shared/infraestructura`, `@/shared/config`; `@/mock-server` **solo** desde `infraestructura/mocks/` |
| Componentes     | `componentes/`     | Pantallas, componentes, `hooks/`, textos. **Raíz de composición**.                                | `aplicacion/`, `dominio/` (tipos), fábrica y stores, `@/shared`, `@/styles`, barriles de otros módulos                      |
| Pruebas         | `tests/`           | `tests/dominio`, `tests/aplicacion`, `tests/infraestructura`, `tests/componentes`, `tests/fakes`. | Todo el módulo                                                                                                              |

```
componentes ──▶ aplicacion ──▶ dominio ◀── infraestructura
     │                                          ▲
     └───────────── (solo fábrica) ─────────────┘
```

### 2.1 · Datos mock: contrato de API + servidor mock

- `src/api/`: **contrato con el backend** (`*.contrato.ts` con DTO + Zod, `endpoints.ts`, `error-api.ts`). Solo importa `zod`.
- `src/mock-server/`: **backend simulado** en el navegador: `db.ts` (memoria + `localStorage` `ambrosia-admin:servidor-mock:v1`, validado con Zod), `seed.ts`, `scenarios.ts`, `handlers/` (uno por recurso), `reglas/` (estados del pedido, permisos por rol, bloqueo por intentos), `calculos/` (porción en gramos, totales de producción).
- El servidor mock **se comporta como el backend**: valida entrada, revisa la sesión y el rol en cada llamada (401 / 403), responde copias y lanza `ErrorApi` con el estado HTTP real.
- El mock del admin **no comparte datos** con el mock de `ambrosia-frontend` (son orígenes distintos en el navegador). Tiene su propia semilla de clientes, platos y pedidos; el backend real los unirá.
- **Cada adaptador mock y cada dato de semilla que vendrá de la base de datos lleva `// TODO:`** con el endpoint de `BACKEND.md`.
- `src/mock-server/seed.ts` ya tiene los **usuarios del equipo** (§12, decisión 2). La SPEC 03 lo integra al resto del servidor mock.

### SOLID aplicado

Como en el proyecto base: un archivo una razón para cambiar, comportamiento nuevo = caso de uso o adaptador nuevo, mock y HTTP intercambiables (pruebas de contrato), puertos pequeños, casos de uso con puertos por parámetro.

---

## 3 · Estructura del proyecto

```
ambrosia-admin/
├─ CEREBRO.md                      # este documento
├─ CLAUDE.md                       # reglas para el asistente de IA
├─ AGENTS.md                       # reglas de Next.js para agentes (lo regenera next dev)
├─ BACKEND.md                      # DOCUMENTO VIVO: lo que el backend debe ofrecer, spec a spec
├─ README.md
├─ specs/                          # 00-guia-specs.md + una spec por entrega
├─ public/images/logo/             # logo-completo.png, logo-texto.png
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx  page.tsx  not-found.tsx  error.tsx  global-error.tsx
│  │  ├─ (publico)/ingresar/page.tsx              # SPEC 04 · <RequiereInvitado>
│  │  └─ (admin)/                                 # SPEC 05 · <RequiereSesion> + <EstructuraAdmin>
│  │     ├─ dashboard/            pedidos/  pedidos/[id]/  pagos/  menu-del-dia/  platos/
│  │     ├─ clientes/  clientes/[id]/  suscripciones/  usuarios/  configuracion/
│  │     ├─ cocina/  produccion/  asignar-entregas/  pedidos-asignados/  mis-entregas/  mi-perfil/
│  ├─ modulos/
│  │  ├─ autenticacion/   # ingreso correo+contraseña, sesión, bloqueo por intentos, guardas por rol
│  │  ├─ navegacion/      # solo componentes/: menú lateral, barra superior, menú desplegable por rol
│  │  ├─ dashboard/       # indicadores del día
│  │  ├─ pedidos/         # lista con filtros, detalle, cambio de estado
│  │  ├─ pagos/           # pagos por confirmar y confirmados
│  │  ├─ menu-del-dia/    # secciones del menú y activación de platos
│  │  ├─ platos/          # catálogo por 100 g/ml, macros y kcal, categorías de plato
│  │  ├─ clientes/        # lista y ficha del cliente
│  │  ├─ suscripciones/   # pantalla bloqueada
│  │  ├─ usuarios/        # usuarios del equipo y su rol
│  │  ├─ configuracion/   # horario, entrega inmediata, franjas, zonas, recojo, métodos de pago
│  │  ├─ cocina/          # Kanban / tabla y etiqueta del táper
│  │  ├─ produccion/      # porciones y gramos del día
│  │  ├─ entregas/        # asignar entregas (admin) y mis entregas (repartidor)
│  │  ├─ seguimiento-entregas/ # pedidos asignados del día por repartidor (admin, SPEC 22)
│  │  └─ mi-perfil/       # datos propios y cambio de contraseña (SPEC 21)
│  ├─ api/                # contrato con el backend (SPEC 03)
│  ├─ mock-server/        # backend simulado (SPEC 03); seed.ts ya existe
│  ├─ shared/             # copiado del frontend: componentes, hooks, utils, config, infraestructura, providers, textos, tests
│  └─ styles/             # tema MUI: tokens, components, themes
├─ .claude/launch.json    # pnpm dev en 3005
└─ configuración: eslint.config.mjs · next.config.ts · tsconfig.json · vitest.config.mts · pnpm-workspace.yaml
```

Reglas: no se crean carpetas vacías "por si acaso"; `navegacion/` y `suscripciones/` solo tienen `componentes/`; cada módulo nuevo ya está en `MODULOS` de `eslint.config.mjs`.

### Dependencias permitidas entre módulos (siempre por barril)

| Módulo                 | Depende de      | Para qué                                          |
| ---------------------- | --------------- | ------------------------------------------------- |
| `autenticacion`        | —               |                                                   |
| `navegacion`           | `autenticacion` | usuario, rol, cierre de sesión, secciones por rol |
| `platos`               | —               |                                                   |
| `menu-del-dia`         | `platos`        | agregar platos del catálogo y ver su detalle      |
| `configuracion`        | —               |                                                   |
| `clientes`             | —               | lee su propio recurso                             |
| `pedidos`              | —               | lee su propio recurso                             |
| `pagos`                | —               | confirma o rechaza; invalida `["pedidos"]`        |
| `cocina`               | —               | lee pedidos pagados; invalida `["pedidos"]`       |
| `produccion`           | —               | lee su propio resumen                             |
| `entregas`             | —               | asigna y entrega; invalida `["pedidos"]`          |
| `seguimiento-entregas` | —               | lee asignados; clave `["pedidos","asignados",…]`  |
| `dashboard`            | —               | lee su propio resumen                             |
| `usuarios`             | `autenticacion` | usuario en sesión (no desactivarse a sí mismo)    |
| `suscripciones`        | —               |                                                   |

Las insignias del menú (pagos por confirmar, por preparar, listos) vienen de `GET /admin/contadores`. `navegacion` no depende de `dashboard`: recibe los contadores por una ranura (prop) que llena `src/app/(admin)/layout.tsx` con el hook del barril de `dashboard` (SPEC 16). Hasta entonces la ranura queda en `null`.

---

## 4 · Convenciones de nombres

Idénticas al proyecto base:

- **Español**: negocio, arquitectura, capas (`dominio/`, `aplicacion/`, `infraestructura/`, `componentes/`), módulos, contratos (`pedidos.contrato.ts`), textos (`cocina.textos.ts`), todo el código (funciones, variables, tipos, componentes), rutas web (`/asignar-entregas`).
- **Inglés**: lo técnico (`styles/`, `tokens/`, `themes/`, `components/` de estilos, `hooks/`, `tests/`, `fakes/`, `setup/`, `mocks/`, `http/`, `mappers/`, `stores/`, `providers/`, `utils/`, `config/`, `api/`, `mock-server/`, `handlers/`, `db.ts`, `seed.ts`, `scenarios.ts`, `endpoints.ts`, `env.ts`, `routes.ts`…).
- Formato: archivos `kebab-case`; funciones `camelCase`; tipos y componentes `PascalCase`; puertos por rol (`RepositorioPedidos`); adaptadores puerto + tecnología (`RepositorioPedidosMock`); casos de uso en infinitivo (`confirmar-pago.ts`); hooks `use-…`; stores `<nombre>.store.ts`; esquemas `esquema…`; constantes `MAYUSCULAS`.

### Comentarios

- **El código no lleva comentarios.** Única excepción: **`// TODO: <qué falta>`** donde se conecta la API del backend real (adaptadores mock, semillas, fábricas, `ENDPOINTS`, CSP).
- `.env.example` sin comentarios: las variables se documentan en `README.md`.

---

## 5 · Roles y permisos

| Rol             | Pantalla inicial | Ve en el menú                                                                                                                                                                                                                                     |
| --------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `administrador` | `/dashboard`     | Dashboard · Pedidos (+ detalle) · Pagos por confirmar · Menú del día · Platos y calorías · Clientes (+ ficha) · Suscripciones (bloqueada) · Cocina · Producción del día · Asignar entregas · Pedidos asignados · Usuarios y roles · Configuración |
| `cocinero`      | `/cocina`        | Cocina (Kanban / tabla + etiqueta) · Producción del día                                                                                                                                                                                           |
| `repartidor`    | `/mis-entregas`  | Mis entregas                                                                                                                                                                                                                                      |

- Una sola tabla `PERMISOS_POR_ROL` (dominio de `autenticacion`) alimenta el menú, la guarda `RequiereRol` y el texto del rol en el menú.
- Menú en acordeón (SPEC 22): Dashboard suelto arriba; grupos **Pedidos** (Pedidos, Pagos por confirmar) · **Cocina** (Cocina, Producción del día) · **Entregas** (Asignar entregas, Pedidos asignados, Mis entregas) · **Catálogo** (Menú del día, Platos y calorías) · **Clientes** (Clientes, Suscripciones) · **Administración** (Usuarios y roles, Configuración); Cerrar sesión suelto al final. Solo un grupo abierto; empieza abierto el de la ruta; un grupo cerrado suma las insignias de sus secciones; cada rol ve solo los grupos con secciones visibles.
- `/mi-perfil` (SPEC 21) es de los tres roles y no es una sección del menú: se abre desde el menú de usuario (avatar + nombre + rol), junto con Cerrar sesión. El rol `administrador` se muestra como "Administrador".
- `RequiereRol`: si el rol no tiene la ruta, redirige a su pantalla inicial (sin mostrar la pantalla prohibida).
- El servidor mock responde **403 `SIN_PERMISO`** si el rol no puede usar el endpoint. El backend real hace lo mismo (la guarda del frontend es UX).

---

## 6 · Sistema de diseño en código

Todo sale de `src/styles/` (copiado del frontend). Paleta del diseño del admin = paleta de marca: `verdeBosque #183d0a`, `naranja #ec9601`, `miel #ffb207`, `verdeHoja #75a201`, `textoSuave #55684a`, `borde #E3EAD8`, `bordeCampo #D5DFC8`, `suave #F1F6E8`, `activoSuave #EAF2DC`. Fondo del admin: token `fondoAdmin #EEF2E6` (`background.default`). Colores por etapa del pedido en `coloresEtapaPedido` y `coloresBloqueEtapa` ("En camino" usa `#4c6f00` en vez de `#75a201` para cumplir contraste AA).

- Puntos de quiebre: `movil 0` · `tablet 768` · `escritorio 1200` · **`escritorioAmplio 1536` (2xl)**. `useDispositivo()` devuelve los cuatro.
- Piezas propias del admin (SPEC 02): tabla con paginación, tarjeta de indicador (KPI), pastilla de estado del pedido (colores por estado del diseño), insignia de contador del menú, filtros en chips que pasan a `select` en pantallas estrechas, buscador, interruptor (`Switch`), etiqueta de alergia, aviso de bloqueo.
- Reglas de contraste del proyecto base: texto sobre naranja = verde bosque; miel nunca como texto sobre blanco.

---

## 7 · Estado y datos

| Dato                                            | Dónde vive                                             | Persistencia                                                                         |
| ----------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Usuario en sesión (para mostrar)                | `autenticacion/infraestructura/stores/sesion.store.ts` | `localStorage` `ambrosia-admin:sesion:v1` validado con Zod (sin contraseña ni token) |
| Pedidos, pagos, cocina, entregas                | TanStack Query, prefijo `["pedidos"]`                  | caché; **sondeo de 15 s** en Pagos, Cocina, Asignar entregas y Mis entregas          |
| Platos, menú, clientes, usuarios, configuración | TanStack Query por módulo                              | caché                                                                                |
| Avisos breves                                   | `shared/hooks/use-avisos.ts`                           | no                                                                                   |

Convenciones de dominio: IDs `string`; **dinero en céntimos** (`formatearPrecio()` → `"S/ 17.90"`); kcal enteras (`formatearKcal()`); gramos enteros; fechas con `shared/utils/dates.ts` en `America/Lima`, locale `es-PE`; textos solo en `*.textos.ts`.

---

## 8 · Seguridad

### Fase mock (ahora)

- **Las guardas son UX**: `RequiereSesion`, `RequiereInvitado`, `RequiereRol`. El servidor mock valida sesión y rol en cada llamada.
- **Ingreso**: correo + contraseña validados con Zod (correo ≤ 254, contraseña 1–128). Mensaje genérico "Correo o contraseña incorrectos" (no revela si el correo existe). **Bloqueo: 5 intentos fallidos → correo bloqueado 15 min** (lo aplica el servidor mock; código `DEMASIADOS_INTENTOS` 429).
- La contraseña de demostración (`12345`) vive solo en la semilla del mock. **Nunca** se guarda en `localStorage`, store ni caché; el formulario la limpia tras enviar.
- Sin cierre por inactividad (decisión del dueño); la sesión del mock dura 12 h (la SPEC 04 lo fija).
- **Nunca confiar en `localStorage`**: todo lo persistido se valida con Zod al leer.
- **Validar todo con Zod**: formularios, respuestas, parámetros de ruta (`/clientes/[id]`), filtros de búsqueda (`?estado=`).
- **Sin `dangerouslySetInnerHTML`**. Notas y comentarios de clientes se muestran como texto.
- **Capturas de pago**: se muestran como imagen (`<img>` con `blob:`/`data:` en mock; URL firmada del backend después). Nunca se interpretan como HTML.
- **Impresión de etiqueta**: `window.print()` con hoja `@page 80mm 100mm`; sin librerías ni acceso directo a impresoras.
- **Sin secretos en `NEXT_PUBLIC_*`**; variables validadas en `shared/config/env.ts`.
- **Cabeceras** (`next.config.ts`): CSP (`default-src 'self'`, `img-src 'self' data: blob:`, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`), `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy` sin geolocalización/cámara/micrófono/pago, COOP, HSTS en producción, `poweredByHeader: false`. Metadata `robots: noindex`. La SPEC 19 agrega `X-Robots-Tag: noindex, nofollow`.
- **Dependencias**: lista cerrada, `pnpm-lock.yaml` en git, scripts de instalación bloqueados (`pnpm-workspace.yaml`), `pnpm audit` antes de cada entrega.

### Fase backend (SPEC 20)

- `POST /admin/sesion` (correo + contraseña) → cookie `HttpOnly; Secure; SameSite=Strict` de sesión. Contraseñas con **Argon2id**. Bloqueo por intentos en el servidor. **Ningún token en `localStorage`.**
- Anti-CSRF (doble envío) en mutaciones; `credentials: "include"`; tiempo límite; reintento solo en GET.
- Autorización por rol en **cada endpoint** `/admin/...`; el repartidor solo accede a pedidos asignados a él.
- `src/proxy.ts`: redirección por presencia de cookie (comodidad); CSP con nonce; origen del backend en `connect-src` e `img-src`.
- Auditoría en el backend: quién confirmó/rechazó cada pago, quién cambió cada estado (fecha y usuario).

---

## 9 · Pruebas

Iguales al proyecto base: dominio y aplicación ≥ 90 % de cobertura; adaptador mock con prueba de contrato del puerto; mapeadores con DTO válidos e inválidos; servidor mock por handler (entrada válida, inválida, **sin sesión 401, rol sin permiso 403**, reglas); componentes con `renderizarConProveedores()` en los cuatro estados (cargando, error, vacío, datos) y accesibilidad. Pruebas de responsive con `matchMedia` simulado en 375, 768, 1280 y 1536 px.

---

## 10 · Responsive (cuatro tamaños)

|            | Escritorio amplio ≥ 1536 (2xl)                             | Escritorio 1200–1535                                                                                                   | Tablet 768–1199                                            | Celular < 768                                                                           |
| ---------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Navegación | Menú lateral fijo (272 px); el pie abre el menú de usuario | Menú lateral fijo desde 1350 px (`anchoMenuLateralFijo`); por debajo, barra superior 64 px: menú de usuario + botón ☰ | Barra superior 64 px: menú de usuario + botón ☰           | Barra superior 56 px: avatar (menú de usuario) + botón ☰ que despliega el menú         |
| Contenido  | Ancho máximo amplio, grillas con más columnas              | Grillas del diseño (4/6 columnas)                                                                                      | Grillas a 2/3 columnas; filtros en chips → `select` ≤ 1120 | 1 columna (indicadores 2); tablas muestran columnas clave; ventanas a pantalla completa |
| Tablas     | Todas las columnas                                         | Todas las columnas                                                                                                     | Desplazamiento horizontal dentro de la tarjeta             | Filas compactas con las columnas esenciales                                             |

Los cortes del diseño (1120, 960, 860 px de contenedor) se traducen a los puntos de quiebre del tema en la SPEC 02. Accesibilidad: áreas táctiles ≥ 44 px, foco visible, `aria-live` en avisos y contadores, botones reales, `aria-current="page"` en el menú.

---

## 11 · Hoja de ruta (cada punto es su propia spec en `specs/`)

Reglas comunes: `specs/00-guia-specs.md`. Al cerrar cada spec se actualiza `BACKEND.md`.

| Spec                                      | Entrega                                                                                                               | Depende de   |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------ |
| 01 · Base ✅                              | copia adaptada del frontend: stack, tema, shared, ESLint, Vitest, cabeceras, 2xl, puerto 3005                         | —            |
| 02 · Sistema de diseño del admin ✅       | tabla paginada, KPI, pastilla de estado, insignia, filtros, buscador, interruptor, tipografía 2xl                     | 01           |
| 03 · Contrato de API y servidor mock ✅   | `src/api/` base, `src/mock-server/` (db, seed, escenario `demo`, permisos por rol)                                    | 01           |
| 04 · Autenticación e ingreso ✅           | `/ingresar` correo + contraseña, bloqueo por intentos, sesión, `RequiereSesion` / `RequiereInvitado` / `RequiereRol`  | 02, 03       |
| 05 · Navegación y estructura ✅           | `EstructuraAdmin` en 4 tamaños, menú por rol, rutas provisionales                                                     | 04           |
| 06 · Configuración ✅                     | horario de pedidos, entrega inmediata, franjas, zonas, puntos de recojo, métodos de pago                              | 05           |
| 07 · Platos y calorías ✅                 | catálogo paginado, crear/editar plato con componentes, alérgenos e intercambios, vista previa                         | 05           |
| 08 · Menú del día ✅                      | secciones, agregar del catálogo, activar/desactivar, quitar                                                           | 07           |
| 09 · Clientes ✅                          | lista paginada y ficha (datos, alergias, no le gusta, control de hoy, comentarios, historial)                         | 05           |
| 10 · Pedidos y detalle ✅                 | lista con filtros por estado y búsqueda, detalle con cambio de estado                                                 | 06, 07, 09   |
| 11 · Pagos por confirmar ✅               | tarjetas con captura, confirmar / rechazar, pagos confirmados por día                                                 | 10           |
| 12 · Cocina y etiqueta del táper ✅       | Kanban y tabla por franja, Empezar / Marcar listo, etiqueta 80 × 100 mm imprimible                                    | 10           |
| 13 · Producción del día ✅                | porciones a preparar y preparadas, gramos por componente, filtro por plato                                            | 12           |
| 14 · Asignar entregas ✅                  | listos para entregar, entrega directa o delivery con repartidor                                                       | 12           |
| 15 · Mis entregas ✅                      | entregas del repartidor, llamar, marcar entregado                                                                     | 14           |
| 16 · Dashboard ✅                         | indicadores del día, pedidos por estado y por franja, platos más pedidos, insignias del menú                          | 10, 11       |
| 17 · Usuarios y roles ✅                  | lista paginada, agregar / editar usuario con un rol, activar / desactivar                                             | 04           |
| 18 · Suscripciones (bloqueada) ✅         | pantalla bloqueada del diseño y aviso en el menú                                                                      | 05           |
| 19 · Cierre de calidad ✅                 | recorridos por rol, accesibilidad, 4 tamaños, rendimiento, auditoría de seguridad, README                             | 06–18        |
| 21 · Mi perfil y menú de usuario ✅       | menú de usuario (Mi perfil / Cerrar sesión), `/mi-perfil` con cambio de contraseña, Cerrar sesión bajo Configuración  | 05, 17       |
| 22 · Menú agrupado y pedidos asignados ✅ | menú en acordeón por grupos, usuario arriba a la derecha desde 1350 px, `/pedidos-asignados` filtrable por repartidor | 05, 14, 21   |
| 23 · Configuración editable ✅            | agregar / quitar franjas, zonas, puntos de recojo y métodos de pago; sin «Datos de demostración»                      | 06, 19       |
| 24 · Platos por 100 g y categorías ✅     | platos por 100 g / 100 ml (macros → kcal), formulario del diseño, sin postres, «Agregar categoría» en el menú del día | 07, 08       |
| 25 · Rendimiento ✅                       | esqueletos, navegación con CSS, optimistas, listas paginadas sin capturas, carga diferida, Web Vitals, cliente HTTP   | 05, 11–16, 22 |
| 20 · Backend real                         | adaptadores `http/`, sesión con cookie, CSRF, `proxy.ts`, CSP con nonce, quitar mocks                                 | 19 + backend |

---

## 12 · Decisiones del dueño (21-nov-2026)

| #   | Tema                         | Decisión                                                                                                                                                                                                               |
| --- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Roles**                    | 3 roles, **uno por usuario**: administrador (también nutricionista y cajero), cocinero, repartidor. Sin rol "Cajero" separado.                                                                                         |
| 2   | **Usuarios de demostración** | En `src/mock-server/seed.ts` (luego API): `administrador@ambrosia.com`, `cocinero@ambrosia.com`, `repartidor1@`, `repartidor2@`, `repartidor3@ambrosia.com`; contraseña `12345` en todos. El correo identifica el rol. |
| 3   | **Pantalla de ingreso**      | Sin botones "Demo: entrar como…" ni lista de roles.                                                                                                                                                                    |
| 4   | **Backend**                  | El mismo backend de Ambrosía que la web del cliente. `BACKEND.md` documenta lo que agrega el admin (`/admin/...`) y lo que reutiliza.                                                                                  |
| 5   | **Responsive**               | Celular, tablet, escritorio y **2xl = 1536 px**.                                                                                                                                                                       |
| 6   | **Base de código**           | Copiada de `ambrosia-frontend` y adaptada.                                                                                                                                                                             |
| 7   | **Git**                      | Repositorio local `main`, sin remoto. Commit solo cuando el dueño lo pida.                                                                                                                                             |
| 8   | **Recuperar contraseña**     | **No entra** (se quita el enlace "¿Olvidaste tu contraseña?").                                                                                                                                                         |
| 9   | **Suscripciones**            | Pantalla visible pero bloqueada, como el diseño.                                                                                                                                                                       |
| 10  | **Permisos**                 | Administrador ve todo; cocinero: Cocina, Producción y Etiqueta; repartidor: Mis entregas. Guarda por rol en cada ruta.                                                                                                 |
| 11  | **Seguridad de sesión**      | Bloqueo tras 5 intentos fallidos durante 15 min. Sin cierre por inactividad.                                                                                                                                           |
| 12  | **Refresco**                 | Sondeo cada 15 s (Pagos, Cocina, Asignar entregas, Mis entregas, contadores del menú).                                                                                                                                 |
| 13  | **Etiqueta**                 | Impresión del navegador (`window.print()`, `@page` 80 × 100 mm).                                                                                                                                                       |
| 14  | **Puerto**                   | 3005.                                                                                                                                                                                                                  |
| 15  | **Formatos**                 | Iguales al frontend: PEN en céntimos, `America/Lima`, `es-PE`.                                                                                                                                                         |
| 16  | **Specs**                    | Una por módulo.                                                                                                                                                                                                        |
| 17  | **Código del pedido**        | `AM-NNNN`, el mismo de la web del cliente.                                                                                                                                                                             |
| 18  | **Estados del pedido**       | Los de la web del cliente: `recibido`, `en_cocina`, `en_camino`, `listo_para_recoger`, `entregado`. El pago lleva su propio estado `pago.estado`: `por_confirmar`, `confirmado`, `rechazado`. Ver §12.1.               |
| 19  | **Delivery terminado**       | Sigue en `en_cocina` con `listoEnCocinaEn` (fecha). Para el cliente sigue "en cocina" hasta que se asigna repartidor (`en_camino`). El recojo terminado pasa a `listo_para_recoger`.                                   |
| 20  | **Pago rechazado**           | El pedido sigue en `recibido` con `pago.estado = rechazado`; el cliente reenvía la captura y el pago vuelve a `por_confirmar`.                                                                                         |

### 12.1 · Etapa del pedido en el admin

El admin no inventa estados: muestra una **etapa** calculada en el dominio (`calcularEtapaPedido`) a partir de `estado`, `pago.estado`, `tipoEntrega` y `listoEnCocinaEn`. El backend guarda solo los campos compartidos.

| Etapa (admin)         | Texto              | Cómo se calcula                                                            |
| --------------------- | ------------------ | -------------------------------------------------------------------------- |
| `pago_por_confirmar`  | Pago por confirmar | `recibido` + pago `por_confirmar`                                          |
| `pago_rechazado`      | Pago rechazado     | `recibido` + pago `rechazado` (espera nueva captura)                       |
| `por_preparar`        | Por preparar       | `recibido` + pago `confirmado`                                             |
| `en_cocina`           | En cocina          | `en_cocina` sin `listoEnCocinaEn`                                          |
| `listo_para_entregar` | Listo              | `en_cocina` + `listoEnCocinaEn` (delivery) o `listo_para_recoger` (recojo) |
| `en_camino`           | En camino          | `en_camino`                                                                |
| `entregado`           | Entregado          | `entregado`                                                                |

### 12.2 · Decisiones técnicas de implementación (SPEC 03–05)

| Tema                    | Decisión                                                                                                                                                                                                                                                                                |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contraseñas en el mock  | Solo en `seed.ts`. `db.usuariosEquipo` (en `localStorage`) no tiene contraseña; `reglas/credenciales.ts` compara contra la semilla.                                                                                                                                                     |
| Errores de sesión       | Solo el 401 `NO_AUTENTICADO` se traduce a `ErrorNoAutenticado` y dispara el cierre global (aviso "Tu sesión terminó"). `CREDENCIALES_INVALIDAS`, `USUARIO_INACTIVO` y `DEMASIADOS_INTENTOS` llegan a la pantalla de ingreso como `ErrorIngreso`. 403 `SIN_PERMISO` → `ErrorSinPermiso`. |
| Una sola tabla de roles | El menú (`seccionesDe(rol)`) y cada página (`rolesQuePuedenVer(RUTAS.x)`) derivan los roles de `PERMISOS_POR_ROL`; la lista de secciones no repite roles.                                                                                                                               |
| Fecha del encabezado    | `EncabezadoPagina` (navegación) calcula el día de Lima en el cliente para no congelar la fecha en el HTML estático.                                                                                                                                                                     |
| Suscripciones           | En el menú es un botón con candado que muestra un aviso breve; `/suscripciones` existe con la pantalla provisional hasta la SPEC 18.                                                                                                                                                    |

### 12.3 · Decisiones técnicas de implementación (SPEC 06–19)

| Tema                    | Decisión                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Pedidos                 | `db.pedidos` es el núcleo: pagos, cocina, producción, entregas, dashboard y contadores lo leen y cambian. Cada módulo tiene su propio DTO (cocina sin datos de pago). Todo lo que cambia un pedido invalida `["pedidos"]`; por eso las claves de otros módulos empiezan con `"pedidos"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Etapa                   | `?estado=` de `/pedidos` y de los enlaces del dashboard es una **etapa** (§12.1), no un estado de la web del cliente. `en_cocina → en_camino` del delivery solo ocurre al asignar repartidor.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Platos                  | Se agregó `POST /admin/platos/previa` (vista previa de un plato sin guardar). El cliente de referencia se elige en la ventana (600 kcal por defecto). Alérgenos de lista cerrada en pantalla.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Menú del día            | Cada cambio es inmediato (sin Publicar) y solo se edita hoy.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Contadores              | Clave `listos` (la de la navegación) en lugar de `listosParaEntregar`. El repartidor recibe `{}`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Usuarios                | Contraseña nueva ≥ 12 caracteres; en el mock solo vive en memoria.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Menú (SPEC 22)          | Desde 1350 px el botón de usuario va en el encabezado de la pantalla, a la derecha de la fecha, por una ranura de `shared` (`ProveedorRanuraEncabezado`) que llena `EstructuraAdmin`; si la pantalla no tiene encabezado (detalle de pedido, ficha de cliente), la estructura lo pinta arriba a la derecha.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Pedidos asignados       | `GET /admin/entregas/asignados`: pedidos del día con repartidor (en camino o entregados), resumen por repartidor activo o con pedidos, filtro `repartidorId`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Configuración (SPEC 23) | Cada lista (franjas, zonas, puntos de recojo, métodos de pago) se reemplaza completa al guardar: sin `id` se crea, ausente se borra. Métodos de pago libres. Nuevo `PUT /admin/configuracion/puntos-recojo`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Platos (SPEC 24)        | Plato y precio por 100 g (100 ml si la categoría usa ml). Solo se escriben gramos de proteína, carbohidratos y grasa; kcal = 4/4/9 por gramo. Sin componentes, intercambios, ingredientes, alérgenos ni vista previa. Sin postres. «Plato» se muestra como «Menú».                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Categorías (SPEC 24)    | Las categorías de plato son datos (`GET/POST /admin/categorias-plato`): 4 base fijas y las que cree el administrador desde el Menú del día (nombre + unidad). Cada categoría es una sección del menú. Desde el 25-nov-2026 se editan y eliminan (ver «Ajustes»). Aún no llegan a pedidos, cocina ni producción.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Ajustes (25-nov-2026)   | Ensaladas con porción fija (`porcionFija`): mediana 150 g S/ 3 y grande 300 g S/ 5, precio por porción. Bebida por defecto 250 ml; sin bebida/ensalada se muestra 0 ml / 0 g. Sin número de operación en pedidos ni pagos. Categorías: las base solo se renombran; las nuevas se editan y se eliminan si no tienen platos (sección = nombre de la categoría). Platos: «Eliminar» con confirmación, 409 si están en el menú de hoy o futuro. Producción filtra por tipo (Menú, Carbohidratos, Bebidas, Ensaladas). Pedidos asignados abre el detalle en una ventana; se quitó la pantalla `/pedidos/[id]` (y con ella «Cambiar estado» e historial del pedido). Acciones de cocina con color por estado: Empezar naranja, Marcar listo verde hoja, Etiqueta verde bosque. |
| Mock                    | Se quitó «Reiniciar datos» (SPEC 23). Para volver a la semilla se borra `ambrosia-admin:servidor-mock:v1` del navegador.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

### 12.4 · Decisiones técnicas de rendimiento (SPEC 25, 26-nov-2026)

| Tema                 | Decisión                                                                                                                                                                                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Número de spec       | Se pidió como SPEC 21, pero ese número ya era «Mi perfil»; queda como **SPEC 25**.                                                                                                                                                                                            |
| Dependencias         | `babel-plugin-react-compiler` y `@next/bundle-analyzer`, solo como devDependencies. `pnpm analizar` = `next build --webpack` con el analizador.                                                                                                                              |
| Invalidación         | Mutaciones de pedidos con `mutationKey` que empieza por `"pedidos"`: `onMutate` optimista, `onError` vuelve atrás, `onSettled` marca `["pedidos"]` vieja sin volver a pedir (`refetchType: "none"`) y solo vuelve a pedir su clave. Los contadores del menú escuchan la caché de mutaciones y se refrescan al terminar. |
| Contadores           | Se piden en un componente hoja (`ContadoresDelMenu`) y llegan a la navegación por contexto. En `/dashboard` vienen dentro del resumen (`ResumenDiaDto.contadores`) y no se pide `/admin/contadores` aparte.                                                                     |
| Listas               | Pagos pendientes, mis entregas y pedidos asignados se paginan en el servidor. La tabla de cocina sigue paginada en pantalla porque comparte datos con el Kanban. Las capturas solo se piden al abrir la ventana.                                                              |
| Navegación           | Barra superior y menú lateral se eligen con CSS (`consultaMenuLateralFijo`), no con `useMediaQuery`. `useDispositivo` solo donde cambia la lógica (ventana a pantalla completa, columnas esenciales, filtros a `select`).                                                          |
| Carga diferida       | Ventanas y formularios que se abren con un clic van con `next/dynamic` y se montan tras la primera apertura (`useMontadaAlAbrir`).                                                                                                                                              |
| Medición             | `MedirVitales` envía Web Vitals por `sendBeacon` solo si existe `NEXT_PUBLIC_URL_METRICAS`. `URL_CDN` (servidor) es el `assetPrefix`.                                                                                                                                         |
| Cliente HTTP         | `shared/infraestructura/http/cliente-http.ts`: 10 s de tiempo límite, reintento solo en GET y errores con la forma de `ErrorApi` (`shared/` no puede importar `@/api`).                                                                                                        |
| Scripts de terceros  | Ninguno hoy; si llegan, `next/script` con `strategy="lazyOnload"`.                                                                                                                                                                                                          |

### Pendientes de decisión (no se implementan hasta que el dueño responda)

| #   | Tema                            | Qué hay que decidir                                                                                                                                                                                                                 | Spec |
| --- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| P3  | **Horario y entrega inmediata** | El cliente cierra pedidos a las 11:00 con franjas de 30 min de 12:00 a 2:00; el admin configura hora de inicio/fin, "entrega inmediata" (25–35 / 35–45 / 45–60 min) y una franja 2:00–2:30. ¿La app del cliente ofrece "Inmediata"? | 06   |
| P4  | **Zonas de delivery**           | El diseño trae Chiclayo (cercado) S/ 5, José Leonardo Ortiz S/ 6 y La Victoria S/ 6 marcados como "montos de ejemplo"; el cliente hoy solo tiene Chiclayo S/ 5.                                                                     | 06   |
| P6  | **Tercer repartidor**           | El diseño solo nombra a Pedro Silva y Jorge Ruiz; "Hugo Vega" (`repartidor3@`) es un nombre ficticio provisional.                                                                                                                   | 03   |
| P7  | **Comentarios del cliente**     | La ficha muestra "comentarios" con fecha: ¿de dónde salen (notas de pedidos, comentarios de la nutricionista, otra fuente)? ¿El administrador puede escribirlos?                                                                    | 09   |
| P8  | **Publicar el menú**            | El diseño guarda un estado "publicado" del menú del día: ¿hay botón Publicar o cada cambio es inmediato?                                                                                                                            | 08   |
