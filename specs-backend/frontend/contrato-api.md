# Contrato de la API de Ambrosía (para el equipo de backend)

Este directorio es la **fuente de verdad del contrato** entre la web de usuario y el backend. Cada `*.contrato.ts` define los DTO con esquemas Zod (tipos + validación); `endpoints.ts` lista las rutas y `error-api.ts` la forma de los errores. Mientras no existe el backend, `src/mock-server/` implementa este mismo contrato en el navegador: sus handlers son la referencia ejecutable de las reglas que se describen aquí.

> Los nombres de los campos están en español, salvo los que vienen de la API de Metabolica (`session_id`, `preguntaFinal`, `components`, `clientTime`…), que se conservan tal cual.

## Convenciones

| Tema          | Regla                                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| IDs           | `string` `^[a-z0-9-]{1,64}$` (listos para UUID en minúsculas).                                           |
| Dinero        | **Céntimos enteros** (`precioCentimos: 1790` = S/ 17.90). El backend calcula precios y totales.          |
| Calorías      | Enteras (`kcal`).                                                                                        |
| Fechas y hora | Instantes en ISO 8601 con zona (`2026-11-09T15:00:00.000Z`); días como `YYYY-MM-DD` **en hora de Lima**. |
| Horas         | `HH:mm` de 24 h (`"11:00"`).                                                                             |
| Usuario       | Las rutas `/me/...` son del usuario de la sesión (cookie). Nunca se envía un `usuarioId` desde la web.   |
| Textos libres | Sin `<`, `>` ni caracteres de control; longitudes máximas en cada esquema.                               |

## Sesión y seguridad esperada

- `POST /sesion/google` recibe `{ credencialGoogle }` (ID token de Google). **El backend verifica el token con Google** y responde `SesionDto` dejando una cookie `HttpOnly; Secure; SameSite=Lax`. Ningún token va a `localStorage`.
- `GET /sesion` → `SesionDto` o **401**; `DELETE /sesion` cierra.
- Mutaciones con cabecera anti-CSRF (la definirá el backend; la web la enviará desde `shared/infraestructura/http-client.ts`).
- Un 401 en cualquier ruta hace que la web cierre la sesión y vuelva a `/ingresar`.

## Errores

Todas las respuestas de error tienen la forma `ErrorApiDto`:

```json
{
  "estado": 422,
  "codigo": "VALIDACION",
  "mensaje": "Los datos enviados no son válidos.",
  "campos": { "consumidor.telefono": "…" }
}
```

| `codigo`           | `estado` | Cuándo                                                                          |
| ------------------ | -------- | ------------------------------------------------------------------------------- |
| `NO_AUTENTICADO`   | 401      | Sin sesión o sesión vencida.                                                    |
| `NO_ENCONTRADO`    | 404      | El recurso no existe (p. ej. sin pedido activo, plan aún no calculado).         |
| `CONFLICTO`        | 409      | Estado que no permite la acción (sin plan, sin control de hoy, ya entregado).   |
| `PEDIDO_YA_EXISTE` | 409      | Ya hay un pedido para hoy (otra clave de idempotencia).                         |
| `VALIDACION`       | 422      | La entrada no cumple el esquema; `campos` trae `ruta.del.campo → mensaje`.      |
| `REGLA_NEGOCIO`    | 422      | Regla del negocio (alergia, franja inválida, zona sin reparto…).                |
| `PEDIDOS_CERRADOS` | 422      | Después de la hora límite (11:00 a. m. Lima). El `mensaje` se muestra tal cual. |
| `INTERNO`          | 500      | Error inesperado.                                                               |

El `mensaje` se muestra al usuario en algunos casos (pedidos cerrados, pedido existente): debe estar en español y ser amable.

## Endpoints

| Recurso        | Método y ruta                                                   | Entrada                                                | Salida                                   | Contrato                     |
| -------------- | --------------------------------------------------------------- | ------------------------------------------------------ | ---------------------------------------- | ---------------------------- |
| Sesión         | `POST /sesion/google`                                           | `IniciarSesionGoogleDto`                               | `SesionDto`                              | `sesion.contrato.ts`         |
|                | `GET /sesion` · `DELETE /sesion`                                | —                                                      | `SesionDto` · 204                        |                              |
| Perfil         | `GET /me/perfil`                                                | —                                                      | `PerfilDto`                              | `perfil.contrato.ts`         |
|                | `POST /me/perfil/alergias` · `/no-me-gusta`                     | `AgregarIngredienteDto`                                | `PerfilDto`                              |                              |
|                | `DELETE /me/perfil/alergias/{nombre}` · `/no-me-gusta/{nombre}` | —                                                      | `PerfilDto`                              |                              |
|                | `PUT /me/perfil/datos-iniciales`                                | `DatosInicialesDto`                                    | `PerfilDto`                              |                              |
|                | `POST /me/perfil/consentimientos`                               | `RegistrarConsentimientoDto`                           | `PerfilDto` (con `consentimiento`)       |                              |
| Medidas        | `POST /me/medidas` · `GET /me/medidas`                          | `MedidasDto` (snake_case, con `objetivo_nutricional`)  | `MedidasDto` · 404 sin medidas           | `medidas.contrato.ts`        |
| Plan calórico  | `GET /me/plan-calorico`                                         | —                                                      | `PlanCaloricoDto` · 404 sin plan         | `plan-calorico.contrato.ts`  |
| Asistente      | `POST /chat/init`                                               | `IniciarChatDto`                                       | `MensajeResponseDto`                     | `asistente.contrato.ts`      |
|                | `POST /chat/message`                                            | `EnviarMensajeChatDto`                                 | `MensajeResponseDto`                     |                              |
|                | `POST /chat/sessions/{id}/close`                                | —                                                      | 204                                      |                              |
| Control diario | `GET /me/control-diario?fecha=YYYY-MM-DD`                       | —                                                      | `ControlDiarioDto` · 404 sin control     | `control-diario.contrato.ts` |
|                | `GET /catalogo/ejercicios`                                      | —                                                      | `EjercicioCatalogoDto[]`                 |                              |
| Menú           | `GET /menu/del-dia?fecha=YYYY-MM-DD`                            | —                                                      | `MenuDelDiaDto`                          | `menu.contrato.ts`           |
|                | `GET /menu/platos/{id}`                                         | —                                                      | `PlatoDto`                               |                              |
|                | `POST /menu/platos/{id}/porcion`                                | `PedirPorcionDto`                                      | `PorcionDto` (gramos y precio por parte) |                              |
| Entrega        | `GET /config/entrega`                                           | —                                                      | `ConfigEntregaDto`                       | `pedido.contrato.ts`         |
|                | `GET /me/direccion-entrega` · `PUT`                             | `GuardarDireccionDto`                                  | `DireccionDto` · 404 sin dirección       |                              |
|                | `GET /geo/direccion?lat=&lng=`                                  | `ConsultaDireccionDePuntoDto` (query)                  | `DireccionDePuntoDto` (nulls si no hay)  |                              |
| Pagos          | `GET /pagos/datos`                                              | —                                                      | `DatosPagoDto`                           | `pago.contrato.ts`           |
| Pedidos        | `POST /pedidos`                                                 | `CrearPedidoDto` (**multipart** con la imagen)         | `PedidoDto`                              | `pedidos.contrato.ts`        |
|                | `GET /me/pedidos/activo`                                        | —                                                      | `PedidoDto` · 404 sin pedido activo      |                              |
|                | `GET /me/pedidos?mes=YYYY-MM`                                   | —                                                      | `PedidosDelMesDto`                       |                              |
| Notificaciones | `GET /me/notificaciones`                                        | —                                                      | `ListaNotificacionesDto`                 | `notificaciones.contrato.ts` |
|                | `POST /me/notificaciones/{id}/leida`                            | —                                                      | `NotificacionDto`                        |                              |
| Reclamaciones  | `POST /reclamaciones` (sin sesión)                              | `HojaReclamacionDto` (**multipart**, hasta 3 imágenes) | `ConstanciaReclamacionDto`               | `reclamaciones.contrato.ts`  |
|                | `GET /config/proveedor` (sin sesión)                            | —                                                      | `ProveedorDto`                           |                              |

El cliente no cambia el estado de su pedido: el backend lo cambia desde la cocina (web de administración).

## Reglas que el backend debe revalidar

La web valida todo para dar buena experiencia, pero **nunca es la única barrera**:

1. **Pedido** (`POST /pedidos`)
   - Sesión, plan calórico y **Control Diario de hoy** existentes (si no: 409 `CONFLICTO`).
   - Hora límite: antes de las **11:00 a. m. de Lima** (si no: 422 `PEDIDOS_CERRADOS` con el teléfono de atención en el mensaje).
   - El plato está en el menú de hoy y las opciones (carbohidrato, bebida, ensalada) son del plato.
   - **Alergias**: un plato con un ingrediente/alérgeno de las alergias del perfil se rechaza (422 `REGLA_NEGOCIO`).
   - Franja válida de la configuración; delivery exige dirección guardada **dentro de una zona activa**.
   - **Precio, costo de entrega, total, gramos y kcal los calcula el servidor**; se ignora cualquier precio que envíe el cliente. El subtotal es la suma del precio de cada parte de la porción (SPEC 19).
   - El pedido guarda las **alergias** del perfil, la **nota**, los **componentes** con gramos/ml, los cubiertos y `estadoPago: "por_confirmar"`; crea la notificación "Recibimos tu pedido".
   - Comprobante obligatorio: PNG, JPEG o WebP, ≤ 5 MB, **verificando la firma del archivo**. `origen` = `captura_pago` o `foto_historial`.
   - **Un pedido por día** (409 `PEDIDO_YA_EXISTE`) e **idempotencia** por `claveIdempotencia` (la misma clave devuelve el mismo pedido aunque ya estén cerrados).
   - `cambios` lo arma el servidor comparando la elección con el plato base: `"Menestras en vez de arroz"`, `"Ensalada regular"`, la bebida y `"Sin cubiertos"` si aplica.
2. **Estados del pedido**: `recibido → en_cocina → en_camino → entregado` (delivery) o `recibido → en_cocina → listo_para_recoger → entregado` (recojo). `historialEstados` guarda cada cambio con su hora. Pedido actual (`/me/pedidos/activo`) = el de hoy en cualquier estado, también `entregado`; el historial lo recibe al día siguiente. El historial por mes se ordena del más reciente al más antiguo.
3. **Reclamaciones**: validación completa (422 con `campos`); número correlativo **por año** `RC-AAAA-NNNNNN` que nunca se reutiliza; fecha del servidor; `plazoRespuestaHasta` = registro + **15 días hábiles** (sin sábados, domingos ni feriados nacionales); copia al correo del consumidor; la hoja **no se edita ni se borra**; funciona sin sesión.
4. **Perfil**: ingredientes de 2 a 40 caracteres (letras, espacios y tildes), sin duplicados (comparación sin mayúsculas ni tildes), hasta el máximo de la lista.
   - **Datos iniciales** (`PUT /me/perfil/datos-iniciales`): año de nacimiento con edad entre **16 y 99 años** según el año actual de Lima (si no: 422 `VALIDACION`) y sexo `hombre` · `mujer`. Si el perfil ya tiene datos nutricionales, el servidor actualiza también `datos.sexo` y `datos.edad` (el plan no se recalcula solo: lo rehace el asistente).
   - **Consentimientos** (`POST /me/perfil/consentimientos`): exige los **4 tipos** (`terminos`, `privacidad`, `datos_salud`, `aviso_nutricional`) con `aceptado: true` (si no: 422) y la **versión vigente** de los textos (`VERSION_CONSENTIMIENTO`, si no: 409 `CONFLICTO`). La fecha `aceptadoEn` la pone el servidor. Una versión nueva de los textos obliga a aceptar otra vez.
5. **Asistente**: el servidor guarda el estado autoritativo de cada conversación; el `estado` que reenvía el cliente no se usa para decidir. Mensajes ≤ 500 caracteres.
6. **Dirección**: texto seguro y coordenadas dentro de una zona de reparto activa (422 si no).

## Cálculos (los hace el servidor, no la web)

- IMC = peso / talla² · GER con **Katch-McArdle** (`500 + 22 × masa libre de grasa`) si hay báscula, o **Mifflin-St Jeor** si no · gasto total base = GER × factor de actividad (tabla `factores-actividad`).
- Gasto total de hoy = gasto total base + kcal del ejercicio del Control Diario (MET × peso × horas).
- Objetivo: peso inicial = peso real (IMC ≤ 30) o peso real / altura en m (IMC > 30) · déficit diario = peso inicial × % × 7,700 / días (fijo) · **calorías objetivo = GDT − déficit diario**, nunca menores que el GER (422). Masa muscular: sin déficit.
- Reparto **35 / 40 / 25 %** (desayuno 07:30, almuerzo 13:00, cena 19:30) sobre las **calorías objetivo** (+ ejercicio en el Control Diario). Proteína, grasa y carbohidratos con los mismos porcentajes.
- Porción del plato (SPEC 19): con las metas del almuerzo de hoy (kcal y macros de `reparto[almuerzo]`), plato = proteína ÷ proteína por 100 g (80–600 g); ensalada 150 g y bebida 300 ml fijas (configurables); carbohidrato = carbohidratos que faltan ÷ carbohidratos por 100 g (0–500 g). Gramos redondeados a 5 g; precio de cada parte = gramos ÷ 100 × precio por 100 g, redondeado a 10 céntimos. Carlos: seco 305 g + arroz 255 g + chicha 300 ml + ensalada fresca 150 g = 947 kcal · S/ 23.50.
- Caso de referencia (Carlos, 53 años, 180 cm, 85.5 kg, sedentario, 15 % en 12 meses): IMC 26.4 · GER 1,720 · GDT 2,064 · déficit 270.55 → calorías objetivo **1,793** · con correr moderado 60 min (+624) → objetivo de hoy 2,417 → almuerzo de hoy **967**.

Las pruebas de `src/mock-server/tests/calculos/` reproducen estos números.

## Diferencias con la API de Metabolica

La web reutiliza el asistente de Metabolica (`MensajeResponseDto`, `session_id`, `components`, `botones`) con estos cambios:

- El flujo `PLAN_CALORICO` reemplaza `INICIAL + MEDIDAS + OBJETIVO`: toma sexo y edad de `datosIniciales` (SPEC 17), pide peso, altura, actividad y báscula, pregunta el objetivo de pérdida, muestra el resumen con déficit y calorías objetivo, envía un solo `POST /me/medidas` (con `objetivo_nutricional`) al confirmar, y termina con alergias y lo que no le gusta. No pregunta proteína (va en el Control diario) ni comidas (siempre 3).
- `MensajeResponseDto.entrada` indica qué acepta el campo: `texto`, `opciones` (la web oculta el campo) o `numero` con rango (la web bloquea Enviar y avisa).
- El flujo `CONTROL_DIARIO` es el `EJERCICIOS_DIARIOS` de Metabolica **sin despensa**: proteína del día (`estrategiaProteina`) y ejercicio del día (catálogo con MET e intensidad en el nombre: "Correr moderado").
- Componentes de mensaje propios de Ambrosía: `plan_calorico`, `control_diario` (además de `datos_paciente`, `resumen_medidas`, `calendario_inteligente`).
- El reparto es fijo en 3 comidas 35/40/25 sobre el gasto total del día.

## Datos que hoy vienen del mock y deben venir del backend

Hora límite y teléfono de atención, franjas de entrega, zonas de reparto y costo de delivery, local de recojo, datos de pago (Yape, Plin, transferencia), menú del día con ingredientes y alérgenos, datos del proveedor del Libro de Reclamaciones y la lista de feriados nacionales.
