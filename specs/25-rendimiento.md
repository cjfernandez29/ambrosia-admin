# SPEC 25 · Rendimiento

> Estado: **implementada en mock** (26-nov-2026) · Depende de: 05, 11, 12, 14, 15, 16, 22 · Guía: `specs/00-guia-specs.md` · Cerebro: §1, §7, §12.3
>
> Se pidió como «SPEC 21 · Rendimiento», pero la 21 ya es «Mi perfil y menú de usuario» (y existen la 22, 23 y 24). Para no repetir números se registra como **SPEC 25**.

## 1 · Objetivo

El equipo ve cada pantalla con su forma final desde el primer instante, las acciones responden al toque aunque la red sea lenta y las listas del día no descargan imágenes ni cientos de filas cada 15 s.

## 2 · Alcance

**Entra:**

- `next.config.ts`: AVIF/WebP y `minimumCacheTTL` en `images`, `reactCompiler: true`, `assetPrefix` desde `URL_CDN` (variable de servidor validada en `shared/config/env.ts`), `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` en `/images/:path*`, `@next/bundle-analyzer` con `pnpm analizar`. `compress` queda por defecto (gzip); Brotli va en el proxy o la CDN.
- Fuentes: Outfit solo 600 y 800 (los pesos de los tokens), Nunito 400/600/700/800, solo `latin` (el español cabe en Latin-1). El 900 de la etiqueta pasa al token `pesosTitulo.fuerte` (800).
- Esqueletos: `EsqueletoTarjeta`, `EsqueletoLista`, `EsqueletoTabla` y `EsqueletoPantalla` en `shared/componentes` (override `MuiSkeleton` en `styles/components/skeleton.ts`), un `esqueleto-<pantalla>.tsx` por pantalla que copia su forma, y `src/app/(admin)/loading.tsx`.
- Navegación sin parpadeo: `EstructuraAdmin` muestra barra superior o menú lateral con CSS (`consultaMenuLateralFijo`); `children` siempre en el mismo nodo. Se borra `useMenuLateralFijo`.
- Contadores del menú en un componente hoja (`ContadoresDelMenu` → `ProveedorContadoresMenu`): el sondeo de 15 s ya no vuelve a pintar la estructura ni la página.
- Actualizaciones optimistas: interruptor del menú del día, Empezar / Marcar listo / mover en cocina, confirmar / rechazar pago, entrega directa, asignar repartidor y marcar entregado.
- Invalidación acotada: sin `invalidateQueries(["pedidos"])` en `onError`; al terminar, `["pedidos"]` se marca vieja sin volver a pedir (`refetchType: "none"`) y solo se vuelve a pedir la clave propia. Los contadores se refrescan solos al terminar cualquier mutación con `mutationKey` que empiece por `"pedidos"`.
- Dashboard: `ResumenDiaDto.contadores`; en `/dashboard` un solo pedido cada 15 s alimenta la pantalla y las insignias.
- Ficha de cliente: los comentarios se piden con el `id` de la ruta en paralelo con la ficha.
- Paginación en contrato, mock y adaptador: pagos pendientes (12 por página), mis entregas (10) y pedidos asignados (10). La tabla de cocina sigue paginada en pantalla (comparte datos con el Kanban).
- Capturas: fuera de `PagoPendienteDto` y de `PedidoAdminDto.pago`; nuevo `GET /admin/pagos/{pedidoId}/captura` al abrir «Ver captura» (`<img loading="lazy" decoding="async">`).
- `next/dynamic` para `ventana-etiqueta`, `ventana-captura`, `ventana-asignar-repartidor`, `ventana-agregar-plato`, `ventana-crear-categoria`, `ventana-detalle-plato`, `formulario-plato`, `formulario-usuario` y la vista de tabla de cocina; las ventanas se montan después de la primera apertura (`useMontadaAlAbrir`).
- `"use client"` quitado de `detalle-pedido.tsx`, `ventana-aviso-pedido.tsx`, `tabla-macros-plato.tsx` y `shared/componentes/pista.tsx`.
- Medición real: `MedirVitales` (`useReportWebVitals`) en `ProveedoresApp`, puerto `ReportadorMetricas` y adaptador `sendBeacon` que solo envía si existe `NEXT_PUBLIC_URL_METRICAS`.
- Cliente HTTP con tiempo límite (`shared/infraestructura/http/cliente-http.ts`) para los adaptadores `http/` de la SPEC 20.
- Requisitos de backend en `BACKEND.md` §16 y `specs/20` §3.1.

**No entra:**

- Virtualización de listas (las listas tienen tope o están paginadas).
- Paginar el Kanban de cocina (las columnas del día son cortas).
- Sacar el mock-server del bundle de producción (SPEC 20).
- Scripts de terceros (no hay; si llegan, `next/script` con `strategy="lazyOnload"`).

## 3 · Roles

Los tres. Cada rol ve sus pantallas con esqueleto y acciones optimistas; los permisos no cambian.

## 4 · Contrato de API

- `pagos-admin.contrato.ts`: `PagoPendienteDto.tieneCaptura` (sin `capturaUrl`), `esquemaConsultaPagosPendientesDto`, `esquemaPaginaPagosPendientesDto`, `esquemaCapturaPagoDto { pedidoId, capturaUrl }`; `ENDPOINTS.pagos.captura`.
- `pedidos-admin.contrato.ts`: `esquemaPagoPedidoDto` sin `capturaUrl`.
- `entregas.contrato.ts`: `MisEntregasDto.entregas` y `PedidosAsignadosDto.pedidos` son `PaginaDto`; consultas con `pagina` y `tamano`. Totales y resumen por repartidor siguen siendo del día completo.
- `dashboard.contrato.ts`: `ResumenDiaDto.contadores: ContadoresDto`.

## 5 · Servidor mock

- `handlers/pagos.ts`: `pendientes(entrada)` paginado y `captura(pedidoId)` (solo administrador; 404 si no hay captura o el pago ya no está por confirmar). La db sigue guardando la captura.
- `handlers/entregas.ts`: `misEntregas` y `asignados` paginados con `paginar`.
- `handlers/dashboard.ts`: `contadoresDe(db, usuario)` compartido por `/admin/contadores` y `/admin/dashboard`.

## 6 · Dominio

- `cocina`: `etapaTrasAcciones(etapa, acciones)`.
- `menu-del-dia`: `conDisponibilidad(menu, seccion, platoId, activo)`.
- `entregas`: `sinPedidoListo`, `conEntregaMarcada`, `TAMANO_PAGINA_MIS_ENTREGAS`.
- `pagos`: `tieneCaptura`, `TAMANO_PAGINA_PENDIENTES`; `seguimiento-entregas`: `TAMANO_PAGINA_ASIGNADOS`.
- `dashboard`: `ResumenDia.contadores`.

## 7 · Aplicación

- `pagos/aplicacion/obtener-captura-pago.ts`; listar pendientes, mis entregas y asignados reciben la página.

## 8 · Infraestructura

- Adaptadores mock con `// TODO:` de las rutas paginadas y de la captura.
- `shared/infraestructura/http/cliente-http.ts` y `shared/infraestructura/metrics/` (`reportador-metricas.ts`, `reportador-beacon.ts` con `// TODO:` del endpoint, `fabrica-reportador-metricas.ts`).

## 9 · Componentes y rutas

- Esqueletos por pantalla en `modulos/<m>/componentes/esqueleto-*.tsx`; `Cargando` queda solo en botones y en la espera de sesión (`PantallaCargando`).
- `EstructuraAdmin` sin `useDispositivo` ni `useMediaQuery`; `MenuUsuario compactoEnMovil` con CSS.
- `src/app/(admin)/layout.tsx`: `RequiereSesion → ContadoresDelMenu → EstructuraAdmin`.
- `useDispositivo` queda donde la lógica lo necesita (ventanas a pantalla completa, columnas esenciales de tablas, filtros a `select`, paginación compacta). Esos componentes se montan después de hidratar la sesión, así que leen el ancho real desde el primer render.

## 10 · Pruebas

- `shared`: esqueletos, `visible-en-ancho.ts` (lee las reglas `@media` de Emotion en jsdom), `useMontadaAlAbrir`, cliente HTTP (tiempo límite, cancelación, reintento GET, sin reintento en mutaciones, forma de error), reportador `sendBeacon` y `MedirVitales` con fake, `env` (`URL_CDN`, `NEXT_PUBLIC_URL_METRICAS`).
- `navegacion`: visibilidad por ancho con CSS y que el contenido no se vuelve a montar al cruzar 1350 px.
- Optimistas con rollback: cocina, menú del día, pagos y entregas.
- Paginación de contrato y handler: pagos pendientes, mis entregas y pedidos asignados; captura 404/403.
- Dashboard: el resumen llena los contadores y una mutación de pedidos los vuelve a pedir.
- Clientes: los comentarios se piden aunque la ficha falle.

## 11 · Criterios de aceptación

- [x] `pnpm verificar` y `pnpm build` en verde.
- [x] Ninguna lista del día trae capturas en base64.
- [x] Ninguna pantalla muestra el bloque gris de 420 px.
- [x] Tocar un interruptor o una acción de cocina, pagos o entregas cambia la pantalla antes de que responda el servidor y vuelve atrás si falla.
- [ ] Revisión en navegador: escritorio sin salto de diseño al cargar, esqueletos visibles con «Slow 4G», `Cache-Control` en `/images/logo/*`, imágenes servidas como `image/avif` (pendiente del dueño, ver §13).

## 12 · Backend

`BACKEND.md` §9 (captura y paginación de pendientes), §12 y §15 (paginación), §13 (`ResumenDiaDto.contadores`) y §16 (requisitos de rendimiento). Resumen en `specs/20` §3.1.

## 13 · Supuestos y pendientes

- **Medir en celular y redes lentas** (`README.md` § Rendimiento): Lighthouse móvil, DevTools con «Slow 4G» y CPU 4× más lenta, y prueba en un celular real por la IP de la LAN (`allowedDevOrigins`). Resultados por anotar aquí:

  | Prueba                          | Resultado |
  | ------------------------------- | --------- |
  | Lighthouse móvil `/cocina`      | pendiente |
  | Lighthouse móvil `/pagos`       | pendiente |
  | Slow 4G + CPU 4×: esqueletos    | pendiente |
  | Celular real por la LAN         | pendiente |
  | `pnpm analizar`: chunks mayores | pendiente |

- `pnpm analizar` usa webpack (`next build --webpack`) porque `@next/bundle-analyzer` no mide Turbopack.
- El cliente HTTP vive en `shared/` y ESLint no deja que `shared/` importe `@/api`: lanza `ErrorRespuestaHttp` con la misma forma que `ErrorApi`, y `conErroresDeDominioAsync` lo traduce igual.
- Mover una tarjeta de «Por preparar» a «Listo» sigue haciendo dos llamadas (empezar + listo); la pantalla las muestra como una sola acción optimista. Si el backend ofrece un endpoint de transición directa, se usa ese.
