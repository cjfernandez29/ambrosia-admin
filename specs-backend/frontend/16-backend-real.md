# SPEC 16 · Conexión con el backend real

> Estado: **pendiente** (espera el backend) · Depende de: 15, 17 + backend publicado · Guía: `00-guia-specs.md` · Requisitos: `requisitos-backend.md`

## 1 · Objetivo

Cambiar los datos mock por el backend real sin tocar dominio, aplicación ni componentes: solo adaptadores `http/`, la sesión y la seguridad del servidor de Next.

**Dos backends** (decisión 2 del cerebro):

| Backend                                 | Qué atiende                                                                                                                                                 | Módulos                                             |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| **API de Metabolica** (ya implementada) | Asistente chat (`/chat/init`, `/chat/message`, `/chat/sessions/{id}/close`) y los **cálculos**: gasto en reposo, gasto total del día y reparto 35 / 40 / 25 | `asistente-chat`, `plan-calorico`, `control-diario` |
| **Backend de Ambrosía**                 | Sesión, perfil, menú y porción, entrega y zonas, pagos, pedidos, seguimiento, historial, reclamaciones, configuración                                       | el resto                                            |

Variables nuevas: `NEXT_PUBLIC_URL_API_METABOLICA` y `NEXT_PUBLIC_URL_API` (Ambrosía), validadas en `env.ts`; ambas en `connect-src` de la CSP. Si el dueño decide exponer Metabolica a través del backend de Ambrosía (recomendado para no compartir sesiones entre dominios), queda una sola URL y no cambia nada más.

## 2 · Requisitos previos (bloqueantes)

- Backend de Ambrosía publicado que cumple `contrato-api.md`.
- API de Metabolica con los agregados de Ambrosía (decisión 4): preguntas de sexo, edad, alergias y no me gusta; contexto `CONTROL_DIARIO` sin despensa; siempre 3 comidas con reparto 35 / 40 / 25 sobre el gasto total del día. **Si el perfil ya trae `datosIniciales` (SPEC 17), el flujo no pregunta sexo ni edad**: empieza en el peso con la edad = año actual de Lima − año de nacimiento.
- Backend de Ambrosía con **datos iniciales y consentimientos** (SPEC 17, ver §5.1).
- Datos reales que hoy son ficticios: datos de pago, local, zonas de reparto y costo, teléfono y correo de atención, datos del proveedor (razón social, RUC, domicilio).
- Textos legales revisados por un abogado (`legal/`).
- Client ID de Google (Google Identity Services) y dominios autorizados.
- Aprobación del dueño para dependencias nuevas si se necesitan (ver §4).

## 3 · Cliente HTTP (`src/shared/infraestructura/http/http-client.ts`)

La base ya existe desde la SPEC 20 (rendimiento):

- `crearClienteHttp({ urlBase: env.urlApi })` con `pedir({ metodo, ruta, cuerpo, signal, tiempoLimiteMs })`.
- `credentials: "include"` (cookie de sesión), `Accept: application/json`, tiempo límite de 15 s con `AbortSignal.any([signal, AbortSignal.timeout(ms)])`.
- Reintento solo en GET (1 vez) ante errores de red, tiempo agotado o 5xx; nunca en mutaciones.
- Respuestas de error con la forma de `ErrorApiDto` → `ErrorHttp` (`estado`, `codigo`, `campos`). `shared/` no puede importar `@/api`, así que el error tiene la misma forma que `ErrorApi` y los adaptadores lo traducen con `conErroresDeDominioAsync` (401 → `ErrorNoAutenticado`, 404, 409, 422). Errores de red y tiempo agotado → `ErrorRed` (`RED` / `TIEMPO_AGOTADO`).

Falta en esta spec:

- Cabecera `X-CSRF-Token` en mutaciones (doble envío: el backend la entrega en una cookie legible `csrf_token`).
- Envío `multipart/form-data` para la captura de pago.
- Reintento de POST solo con `claveIdempotencia`.

## 4 · Autenticación real

- Google Identity Services (script oficial `https://accounts.google.com/gsi/client`, sin dependencia nueva) o `@react-oauth/google` **si el dueño lo aprueba**. Se agrega el origen a la CSP (`script-src`, `frame-src`, `connect-src`).
- `POST /sesion/google` con el ID token → el backend lo verifica y responde con cookie `HttpOnly; Secure; SameSite=Lax`. **Ningún token en `localStorage`.**
- `sesion.store` guarda solo el usuario para mostrar (nombre, iniciales); la verdad es `GET /sesion`.
- `src/proxy.ts` (Next): rutas de `(app)` sin cookie de sesión → redirección a `/ingresar?volver=`; `/ingresar` con cookie → `/menu-del-dia`. Es una comodidad; la autorización real la hace el backend en cada petición.

## 5 · Adaptadores HTTP (uno por puerto)

Para cada módulo: `infraestructura/http/<adaptador>-http.ts` que usa `http-client` + **el mismo mapeador** que el mock. Las fábricas ya eligen por `USAR_MOCKS`.

| Módulo            | Adaptador                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------- |
| autenticacion     | `proveedor-sesion-http.ts`                                                                                                |
| asistente-chat    | `servicio-asistente-http.ts` contra la **API de Metabolica** (`/chat/init`, `/chat/message`, `/chat/sessions/{id}/close`) |
| perfil            | `repositorio-perfil-http.ts`                                                                                              |
| plan-calorico     | `repositorio-plan-calorico-http.ts` (API de Metabolica)                                                                   |
| control-diario    | `repositorio-control-diario-http.ts` (API de Metabolica)                                                                  |
| menu              | `repositorio-menu-http.ts`                                                                                                |
| pedido            | `repositorio-entrega-http.ts`                                                                                             |
| pago              | `repositorio-pagos-http.ts` (captura en `multipart/form-data`)                                                            |
| seguimiento       | `repositorio-seguimiento-http.ts` (el puerto solo tiene `obtenerActivo`; la cocina cambia el estado)                     |
| historial-pedidos | `repositorio-historial-http.ts`                                                                                           |
| ayuda             | sin adaptador (las herramientas de demo se retiraron el 27-nov-2026)                                                     |

### 5.1 · Perfil: datos iniciales y consentimientos (SPEC 17)

Hoy viven en el servidor mock (`handlers/perfil.ts`) y en `repositorio-perfil-mock.ts` con `// TODO:`. El backend de Ambrosía debe:

| Endpoint                          | Entrada                                                                                                          | Salida                                              | Reglas                                                                                                                                                                                             |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /me/perfil`                  | —                                                                                                                | `PerfilDto` con `datosIniciales` y `consentimiento` | `consentimiento` = la última aceptación (`version`, `aceptadoEn` ISO, `plataforma`) o `null`.                                                                                                      |
| `PUT /me/perfil/datos-iniciales`  | `{ anioNacimiento, sexo }` (`DatosInicialesDto`)                                                                 | `PerfilDto`                                         | Edad de **16 a 99 años** según el año actual de Lima (422 `VALIDACION` con `campos.anioNacimiento`). Si hay datos nutricionales, actualiza también `sexo` y `edad` (el plan no se recalcula solo). |
| `POST /me/perfil/consentimientos` | `{ version, plataforma: "web", consentimientos: [{ tipo, aceptado: true }] × 4 }` (`RegistrarConsentimientoDto`) | `PerfilDto`                                         | Los 4 tipos `terminos`, `privacidad`, `datos_salud`, `aviso_nutricional` (422 si falta uno). Versión vigente = `VERSION_CONSENTIMIENTO` (409 `CONFLICTO` si no). Fecha del servidor.               |

- **Evidencia de consentimiento (Ley N.° 29733)**: guardar cada aceptación como registro **inmutable** (usuario, versión de los textos, tipos aceptados, fecha y hora del servidor, plataforma, IP y agente de usuario). No se sobrescribe: una nueva aceptación crea otro registro.
- La **versión vigente** de los textos la decide el backend. Cuando cambie, `GET /me/perfil` devuelve el consentimiento anterior y la web vuelve a pedir la aceptación (`necesitaCompletarPerfil`). Hay que subir también `VERSION_CONSENTIMIENTO` en `src/api/perfil.contrato.ts` y `src/modulos/perfil/dominio/datos-iniciales.ts` (una prueba exige que coincidan).
- La revocación del consentimiento (derecho ARCO) queda por correo, como dice la Política de Privacidad. Si el backend agrega un endpoint, va en una spec nueva.
- En `repositorio-perfil-http.ts`, `guardarDatosIniciales` y `registrarConsentimiento` usan `aDatosInicialesDto` y `aRegistrarConsentimientoDto` del mapeador.

### 5.2 · Registro nutricional: medidas, objetivo y proteína del día (SPEC 18)

Hoy vive en el servidor mock (`handlers/medidas.ts`, efecto `guardarMedidas` en `asistente/motor-flujos.ts`), marcado con `// TODO:`. El backend debe **ampliar un solo endpoint** (no crear uno aparte para el objetivo):

| Endpoint           | Entrada                                                                                                    | Salida                                            | Reglas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /me/medidas` | `MedidasDto` (snake_case, `src/api/medidas.contrato.ts`) con `objetivo_nutricional` y `comidas_por_dia: 3` | `MedidasDto` guardado                             | Peso entero 10–200, altura entera 10–300. Con báscula: % >0 y <100, o kg >0 y < peso. **Recalcula** IMC, GER, GDT y el objetivo con las mismas fórmulas y guarda su resultado (no confía en los números del cliente). 422 `VALIDACION` si el GER no es positivo o el JSON es incoherente. 422 `REGLA_NEGOCIO` si las calorías objetivo son menores que el GER. Si trae objetivo: actualiza los datos nutricionales del perfil, guarda `comidas_por_dia`, rehace el plan (proteína `normal`) y recalcula el control de hoy. |
| `GET /me/medidas`  | —                                                                                                          | `MedidasDto` (el último registro) · 404 sin datos |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

**Base de datos (sugerido):**

- Tabla `factores_actividad` (`codigo` PK, `nombre`, `descripcion`, `factor numeric(4,3)`, `estado` `activo`/`inactivo`), sembrada con `factores-actividad.ts`. El chat solo muestra los activos.
- Tabla `registros_nutricionales` (uno por envío, **historial**: no se sobrescribe): `usuario_id`, `creado_en`, `edad`, `sexo`, `peso_kg`, `altura_cm`, `imc`, `actividad_codigo` (FK) y `actividad_factor` (copia del factor usado), `bascula_inteligente`, `tipo_medicion`, `valor_ingresado`, `unidad`, `masa_grasa_kg`, `masa_libre_grasa_kg`, `metodo`, `ger_kcal`, `gasto_diario_kcal`, `comidas_por_dia`.
- Tabla `objetivos_nutricionales` (1 a 1 con el registro, FK `registro_id`): `codigo`, `nombre`, `porcentaje_objetivo`, `periodo_meses`, `periodo_dias`, `peso_real_kg`, `peso_ajustado_kg`, `peso_inicial_kg`, `perdida_peso_kg`, `deficit_total_kcal`, `deficit_diario_kcal`, `gdt_kcal`, `calorias_objetivo_kcal`. Columnas `numeric(10,2)`. Nullable desde la migración para no romper registros existentes.
- El **déficit diario queda fijo** durante el periodo: se guarda y no se recalcula cada día.

**Fórmulas** (las mismas que `src/mock-server/calculos/gasto-energetico/`):

- Katch-McArdle = `500 + 22 × masa libre de grasa` (masa grasa = `peso × % / 100` o los kg directos). Mifflin-St Jeor = `10 × peso + 6.25 × talla − 5 × edad + 5` (hombre) o `− 161` (mujer). GDT = GER × factor. Siempre con el **peso real**.
- Peso ajustado = `peso real / altura en metros`. Peso inicial = peso real si IMC ≤ 30; peso ajustado si IMC > 30.
- Pérdida = peso inicial × % / 100 · déficit total = pérdida × 7,700 · déficit diario = déficit total / días (90, 180, 365, 365) · calorías objetivo = GDT − déficit diario. Masa muscular: déficit 0 y calorías objetivo = GDT.
- Se mantienen los decimales en las operaciones; se guardan con 2 decimales.

**Plan y control:** `PlanCaloricoDto` suma `deficitDiarioKcal` y `caloriasObjetivoKcal` (el reparto 35/40/25 sale de ahí). `ControlDiarioDto` suma `caloriasObjetivoHoyKcal` (= calorías objetivo + ejercicio, base del reparto y del almuerzo), `estrategiaProteina` (`normal` · `alta` · `muy_alta`) y `proteinaGramosDia`.

**API del asistente (Metabolica):** `MensajeResponseDto.entrada` (`texto` · `opciones` · `numero` con rango) y opciones de hasta 120 caracteres. El servicio del chat llama a `POST /me/medidas` al tocar "Sí ✅, guardar mis datos".

### 5.3 · Dirección del pin del mapa (mejoras 27-nov-2026)

En `/direccion`, al soltar el pin la web pide `GET /geo/direccion?lat=&lng=` y muestra la dirección aproximada, la rellena en el formulario si está vacío y avisa si el punto está fuera de zona. El backend debe:

- Resolver la geocodificación inversa **en el servidor** (Nominatim propio o Google Geocoding con clave privada; nunca desde el navegador) y cachear por coordenadas redondeadas a 5 decimales.
- Responder `DireccionDePuntoDto`: `direccion` (calle y número, 5–120 caracteres, sin `<` ni `>`) o `null`, `distrito` y `zonaId` de la zona activa que contiene el punto, o `null`.
- Validar `lat`/`lng` (422 `VALIDACION`) y limitar la frecuencia por usuario (el mapa pide una vez por cada movimiento).

El seguimiento ya no simula estados desde la web: la cocina cambia el estado y la web lo lee cada 15 s con `GET /me/pedidos/activo`.

Las **pruebas de contrato** de cada puerto (`tests/infraestructura/contrato-*.ts`) se ejecutan también contra el adaptador HTTP apuntando a un entorno de pruebas del backend (script `pnpm test:contrato`, fuera de `pnpm test`).

## 6 · Seguridad del servidor de Next

- CSP con _nonce_ por petición generado en `proxy.ts`; se quita `'unsafe-inline'` de `script-src` (Emotion recibe el nonce vía `AppRouterCacheProvider options={{ nonce }}`).
- `connect-src` con el origen exacto de `NEXT_PUBLIC_URL_API`.
- Build de producción con `NEXT_PUBLIC_USAR_MOCKS=false`: verificar que `src/mock-server/` no aparece en el bundle (gracias a `USAR_MOCKS` literal).

## 6.1 · Rendimiento del backend (SPEC 20)

Requisitos que la SPEC 20 deja escritos para el backend (el frontend no los puede programar):

| Tema                  | Requisito                                                                                                                                                            |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cola de trabajos      | Las tareas lentas van a una cola, fuera de la petición: notificaciones, generación de etiquetas y validación de comprobantes de pago.                                |
| Consultas sin N+1     | Joins o carga por lotes. Nunca una consulta por cada fila de una lista.                                                                                              |
| Índices               | `pedidos (usuario_id, fecha)`, `pedidos (estado, fecha)` y `notificaciones (usuario_id, leida)`.                                                                     |
| Solo columnas del DTO | Cada endpoint selecciona solo las columnas que pide su DTO (`src/api/*.contrato.ts`).                                                                                |
| Caché                 | Redis para el menú del día, la configuración (`/config/entrega`) y el proveedor (`/config/proveedor`). Se invalida al escribir.                                      |
| Conexiones            | Pool de conexiones a la base de datos.                                                                                                                               |
| Observabilidad        | OpenTelemetry con trazas de las peticiones lentas. Recibe las métricas web de `NEXT_PUBLIC_URL_METRICAS` (LCP, CLS, INP, FCP, TTFB) en `POST` JSON por `sendBeacon`. |
| Ubicación             | Servidor en la misma región que la base de datos.                                                                                                                    |
| Escala                | Varias instancias detrás de un balanceador, sin estado: la sesión va en la cookie o en el token.                                                                     |
| CDN                   | `_next/static` e `/images` detrás de una CDN (`URL_CDN` → `assetPrefix`). `/images` sale con `Cache-Control: public, max-age=86400, stale-while-revalidate=604800`.  |
| Compresión            | Brotli en el proxy o la CDN (Next sirve gzip con `compress` por defecto).                                                                                            |
| APIs externas         | Tiempo límite en las llamadas a Google y a la geocodificación.                                                                                                       |
| Fotos de platos       | Servidas desde `NEXT_PUBLIC_URL_FOTOS` (o el origen de la API). Ese origen ya está en `images.remotePatterns` y en `img-src` de la CSP.                              |
| Chat                  | Como evolución, `/chat/message` con streaming SSE. Hoy el frontend solo revela el texto de forma progresiva (`useTextoProgresivo`).                                  |

## 7 · Criterios de aceptación

1. Definición de terminado de la guía.
2. Con `NEXT_PUBLIC_USAR_MOCKS=false` el recorrido completo funciona contra el backend de pruebas.
3. Ningún archivo de `dominio/`, `aplicacion/` ni `componentes/` cambió (salvo textos de errores nuevos si el backend los define).
4. Pruebas de contrato en verde contra mock y contra HTTP.
5. Sin tokens en `localStorage`/`sessionStorage`; cookie `HttpOnly` verificada en el navegador.
