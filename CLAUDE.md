# CLAUDE.md — ambrosia-admin

## Idioma

Responde siempre en español. **El código va en español**: funciones, variables, tipos, componentes y archivos de negocio. **Las carpetas y archivos técnicos van en inglés** (`styles/`, `themes/`, `tokens/`, `hooks/`, `tests/`, `fakes/`, `mocks/`, `http/`, `stores/`, `providers/`, `utils/`, `config/`, `globals.css`, `create-theme.ts`, `env.ts`…). Regla corta: _el archivo técnico se nombra en inglés; lo que contiene se escribe en español_. Tabla completa en `CEREBRO.md` §4.

## Comentarios

**Nada de comentarios en el código** (ni `//`, ni `/* */`, ni JSDoc, ni `{/* */}`), en todo el proyecto. La única excepción es `// TODO: <qué falta>` en el punto exacto donde se va a conectar una API del backend real. Detalle en `CEREBRO.md` §4.

## Antes de cualquier cambio

1. Lee `CEREBRO.md` (fuente de verdad: producto, roles, arquitectura, estructura, seguridad, hoja de ruta y decisiones).
2. Lee la spec que toca en `specs-backend/` (`spec-NN-*.md`). **Cada entrega es una spec; no se adelanta trabajo de otra spec.**
3. Si una decisión contradice el cerebro, se actualiza el cerebro primero.
4. Si una entrega cambia un DTO o un endpoint, se actualiza la spec del backend que lo define (`specs-backend/spec-NN-*.md`) en el mismo cambio.

## Proyecto

Web de administración de **Ambrosía** (Next.js, App Router). La usa el equipo: **3 roles, uno por usuario**: `administrador` (también es la nutricionista y quien confirma pagos), `cocinero` y `repartidor`. El rol se identifica por el usuario (correo) que inicia sesión. Base tomada de `../ambrosia-frontend` (web del cliente); ambos proyectos usan **el mismo backend de Ambrosía**.

Diseño: canvas en claude.ai `https://claude.ai/artifact/4sGXa9Y9FN3DYiPeSWW7aX` (mockup interactivo "Web de administración").

## Estado del proyecto

SPEC 01 · Base **implementada** (21-nov-2026): copiada de `ambrosia-frontend` y adaptada: `src/styles/` (punto de quiebre `escritorioAmplio` 1536 px = 2xl), `src/shared/`, `src/app/` raíz, ESLint con los 14 módulos del admin, Vitest, cabeceras de seguridad (sin geolocalización ni mapas), `pnpm dev` en el puerto **3005**, escenario mock `demo`. Usuarios mock del equipo en `src/mock-server/seed.ts` (contraseña `12345`).

SPEC 02 · Sistema de diseño **implementada** (21-nov-2026): tokens del admin (`fondoAdmin`, colores por etapa del pedido, alturas 44/46 px, tipografía en 4 tamaños), overrides de tabla, switch, tooltip y pestañas, `calcularPaginacion` en `shared/utils/pagination.ts` y componentes `TablaPaginada`, `Paginacion`, `TarjetaIndicador`, `PastillaEstado`, `InsigniaContador`, `FiltrosChips`, `Buscador`, `Interruptor`, `EtiquetaAlergia`, `AvisoBloqueo`, `Pista`, `EncabezadoAdmin`; muestra en `/sistema-diseno` (solo desarrollo). En pruebas, `simularAncho()` de `shared/tests/setup/simular-ancho.ts`.

Decisiones del 21-nov-2026: código `AM-NNNN`, estados del cliente + `pago.estado` + `listoEnCocinaEn`; la pantalla muestra la **etapa** calculada (`CEREBRO.md` §12.1).

SPEC 03 · Contrato y servidor mock **implementada** (21-nov-2026): `src/api/` (errores, paginación, roles, `PREFIJO_ADMIN`, contrato de sesión) y `src/mock-server/` (`db.ts` con `usuariosEquipo` sin contraseña, `sesion`, `intentosIngreso`; escenario `demo`; `reglas/permisos.ts` con `exigirSesion` / `exigirRol`). Clave `ambrosia-admin:servidor-mock:v1`.

SPEC 04 · Autenticación **implementada** (21-nov-2026): módulo `autenticacion` (`PERMISOS_POR_ROL`, `destinoSeguro`, `ErrorIngreso`), `/ingresar`, `/` redirige por rol, `RequiereSesion` / `RequiereInvitado` / `RequiereRol`, bloqueo 5 fallos → 15 min, sesión 12 h.

SPEC 05 · Navegación **implementada** (21-nov-2026): módulo `navegacion` (`EstructuraAdmin` en 4 tamaños, menú por rol, Suscripciones bloqueada, `PantallaProvisional`, `metadataDeSeccion`), layout `(admin)` y una página provisional por ruta. Las insignias reciben `contadores={null}` hasta la SPEC 16. Falta la revisión visual en navegador a 375 / 768 / 1280 / 1536 px.

SPEC 06 a 19 **implementadas** (21-nov-2026): configuración, platos y calorías, menú del día, clientes, pedidos y detalle (núcleo `db.pedidos` + etapas), pagos por confirmar, cocina y etiqueta (80 × 100 mm con `window.print()`), producción, asignar entregas y mis entregas (módulo `entregas`), dashboard y contadores del menú (sondeo 15 s), usuarios y roles, suscripciones bloqueada y cierre de calidad (recorrido completo por rol, `X-Robots-Tag`, botón «Reiniciar datos» —quitado en la SPEC 23—, README y `src/api/README.md`). El contrato del backend está en `specs-backend/spec-01` a `spec-21`.

SPEC 21 · Mi perfil y menú de usuario **implementada en mock** (24-nov-2026): menú lateral desde 1350 px (`anchoMenuLateralFijo`, 272 px) y ☰ por debajo (barra de 64 px desde tablet), sin secciones en fila; `navegacion/menu-usuario.tsx` (Mi perfil / Cerrar sesión, estilos en `styles/components/menu.ts`), "Cerrar sesión" bajo la última sección, `ConfirmacionCerrarSesion`, `metadataDePagina`; módulo `mi-perfil` y `/mi-perfil` (los tres roles) con `PUT /admin/me/contrasena` (`src/api/cuenta.contrato.ts`, `handlers/cuenta.ts`; contraseña actual incorrecta = 422, nunca 401). Rol `administrador` = "Administrador"; el botón de usuario muestra `nombreCorto` (`shared/utils/short-name.ts`). Márgenes verticales de pantalla reducidos (`margenPantalla.*.vertical`, encabezado `mb` 12 px). Dashboard: 7 bloques de estado en una fila, máximo 4 platos más pedidos y gráficos de la misma altura. Backend en `specs-backend/spec-04-sesion-equipo.md`.

SPEC 22 · Menú agrupado y pedidos asignados **implementada en mock** (24-nov-2026): menú lateral y desplegable en acordeón (`navegacion/grupo-menu.tsx`, `gruposNavegacion`, `agruparSecciones`, un grupo abierto a la vez, Dashboard suelto arriba y Cerrar sesión al final); desde 1350 px el botón de usuario sale del pie del menú y va en el encabezado a la derecha de la fecha (`ProveedorRanuraEncabezado` en `shared/componentes/ranura-encabezado.tsx`, con respaldo arriba a la derecha si la pantalla no tiene encabezado); módulo `seguimiento-entregas` y `/pedidos-asignados` (solo administrador) con `GET /admin/entregas/asignados` (filtro `repartidorId`, chips por repartidor, sondeo 15 s). Backend en `specs-backend/spec-15-operacion-pedidos.md`.

SPEC 23 · Configuración editable **implementada en mock** (24-nov-2026): en `/configuracion` se agregan y quitan franjas, zonas, puntos de recojo y métodos de pago (`useFilasEditables`, `BotonAgregar`, `BotonQuitar`); cada `PUT` reemplaza la lista completa, los elementos sin `id` son nuevos y el servidor les asigna uno (`conId` en `handlers/configuracion.ts`); nuevo `PUT /admin/configuracion/puntos-recojo`; `MetodoPagoDto.id` es libre (`METODOS_PAGO` queda solo para el pedido). Se quitó «Datos de demostración» (bloque, `ReiniciadorDatos`, `servidorMock.demo`). Backend en `specs-backend/spec-07-configuracion.md`.

SPEC 24 · Platos por 100 g y categorías **implementada en mock** (25-nov-2026): el plato guarda solo gramos de proteína, carbohidratos y grasa por 100 g (100 ml si su categoría usa ml) y el precio de esa base; kcal 4/4/9 (`calcularKcalMacros` en el dominio para la vista en vivo, `calcularTotalesPlato` en el mock); sin componentes, intercambios, ingredientes, alérgenos ni vista previa; sin postres. Formulario del diseño (`formulario-plato.tsx` + `tabla-macros-plato.tsx`, código de `GET /admin/platos/siguiente-codigo`). Categorías como datos (`db.categoriasPlato`, `GET/POST /admin/categorias-plato`, `handlers/categorias-plato.ts`): 4 base (`plato` = «Menú») y las que crea el administrador con «Agregar categoría» en `/menu-del-dia` (`VentanaCrearCategoria` exportada por `platos`). El menú del día tiene una sección por categoría (`seccion.id === categoria.id`, `db.menusDelDia[dia][categoria]`). Backend en `specs-backend/spec-08-platos-y-menu-del-dia.md`.

SPEC 25 · Rendimiento **implementada** (26-nov-2026; se pidió como «SPEC 21 · Rendimiento», pero la 21 ya es «Mi perfil»): `next.config.ts` con `reactCompiler`, AVIF/WebP, `Cache-Control` en `/images`, `assetPrefix` desde `URL_CDN` y `pnpm analizar` (`@next/bundle-analyzer`, webpack); Outfit solo 600/800 (`pesosTitulo`); esqueletos de marca (`EsqueletoTarjeta`, `EsqueletoLista`, `EsqueletoTabla`, `EsqueletoPantalla`, `styles/components/skeleton.ts`), uno por pantalla y `(admin)/loading.tsx`; `EstructuraAdmin` responsive con CSS (`consultaMenuLateralFijo`; en pruebas `visibleEnAncho()` de `shared/tests/setup/visible-en-ancho.ts`) y contadores por contexto desde `(admin)/contadores-del-menu.tsx`; optimistas con rollback en menú del día, cocina, pagos y entregas (`mutationKey` con prefijo `"pedidos"`, `onSettled` acotado); `ResumenDiaDto.contadores`; pagos pendientes, mis entregas y pedidos asignados paginados; capturas solo por `GET /admin/pagos/{id}/captura`; `next/dynamic` + `useMontadaAlAbrir` en ventanas y formularios; `MedirVitales` + `ReportadorMetricas` (`NEXT_PUBLIC_URL_METRICAS`); `shared/infraestructura/http/cliente-http.ts` con tiempo límite. Backend en `specs-backend/spec-18-rendimiento-y-observabilidad.md` y `specs-backend/spec-20-integracion-admin.md`.

Siguiente: **SPEC 20 · Backend real** (`specs-backend/spec-20-integracion-admin.md`) (adaptadores `http/`, cookie de sesión, CSRF, `proxy.ts`, CSP con nonce). Hoja de ruta en `CEREBRO.md` §11. Falta la revisión visual en navegador a 375 / 768 / 1280 / 1536 px de las pantallas nuevas y decidir los pendientes de `CEREBRO.md` §12.

## Comandos (siempre pnpm, nunca npm ni yarn)

```
pnpm install
pnpm dev             # http://localhost:3005
pnpm build
pnpm lint
pnpm typecheck
pnpm test            # vitest run
pnpm test:vigilar    # vitest
pnpm test:cobertura
pnpm verificar       # typecheck + lint + test
pnpm analizar        # build con @next/bundle-analyzer
```

## Reglas no negociables

1. **Arquitectura hexagonal por módulo**: `src/modulos/<modulo>/{dominio,aplicacion,infraestructura,componentes,tests}` + `index.ts`. La dependencia solo apunta hacia adentro (`componentes → aplicacion → dominio ← infraestructura`).
2. **Otros módulos y rutas solo importan el `index.ts`** de un módulo.
3. `dominio/` es TS puro (solo `zod` y las funciones puras de `@/shared/utils`). `aplicacion/` recibe puertos por parámetro y nunca nombra un adaptador.
4. **Todo `fetch`, `localStorage`, impresión y retraso simulado vive en `infraestructura/`** (`mocks/`, `http/`, `stores/`). Los componentes piden el adaptador a la fábrica del módulo dentro de sus `hooks/`.
5. **Datos mock** detrás de puertos: los adaptadores `mocks/` consultan el **servidor mock** (`src/mock-server/`) usando el **contrato** de `src/api/`; `@/mock-server` solo se importa desde `infraestructura/mocks/`. Cambiar a backend = escribir el adaptador `http/` (mismo mapeador) y poner `NEXT_PUBLIC_USAR_MOCKS=false`.
6. **Cada lugar donde irá una API lleva `// TODO:`** con el endpoint y la spec del backend que lo define (`specs-backend/spec-NN-*.md`) (adaptador mock, semilla, fábrica).
7. **Permisos por rol** en tres capas: menú (oculta), guarda de ruta `RequiereRol` (redirige a la pantalla inicial del rol) y servidor mock (responde 403 `SIN_PERMISO`). El backend real repite la validación en cada endpoint.
8. **Estilos solo desde `src/styles/`** (tema MUI). Nada de colores, radios ni sombras a mano. Solo MUI, sin Tailwind.
9. **Responsive en 4 tamaños**: celular (< 768), tablet (768–1199), escritorio (1200–1535) y escritorio amplio / 2xl (≥ 1536). Cada pantalla se prueba en los cuatro.
10. Íconos solo de **Lucide React** (trazo 1.9). Textos de UI solo en `<modulo>.textos.ts`.
11. **Pruebas en `tests/` del módulo**, replicando sus capas. Casos de uso con fakes. Cada pieza nueva llega con su prueba.
12. Server Components por defecto; `"use client"` solo si hay estado, efectos o eventos.
13. TypeScript `strict`, sin `any`.
14. **Lista cerrada de dependencias** (`CEREBRO.md` §1): ninguna nueva sin aprobación del dueño. Aprobadas como devDependencies: `babel-plugin-react-compiler` y `@next/bundle-analyzer` (SPEC 25).
15. Seguridad (`CEREBRO.md` §8): Zod en todo lo que entra; nunca `dangerouslySetInnerHTML`; sin secretos en `NEXT_PUBLIC_*`; ninguna contraseña ni token en `localStorage`; la pantalla de ingreso **no muestra** los roles ni accesos de demostración.
16. Fechas con `date-fns` + `@date-fns/tz` en `America/Lima`; dinero en céntimos (PEN), formato `es-PE`.
17. Nunca copiar código de `../ambrosia-frontend` sin adaptarlo a las reglas de este proyecto; el diseño manda.
