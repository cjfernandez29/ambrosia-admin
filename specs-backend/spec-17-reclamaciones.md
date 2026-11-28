# SPEC 17 · Libro de Reclamaciones

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01, 02, 03, 07 · Cerebro: §3.3 (módulo `reclamaciones`), §4 (código `RC-AAAA-NNNNNN`), §6 (errores), §7 (throttle 5/hora), §7.1 (Ley N.° 29733)

## 1 · Objetivo

Recibir la hoja virtual del Libro de Reclamaciones desde la web del cliente, **sin sesión**, y dejarla registrada de forma legalmente válida:

- Número correlativo por año `RC-AAAA-NNNNNN`, sin huecos ni repetidos.
- Fecha del servidor y plazo de respuesta de 15 días hábiles con los feriados de la base.
- Datos personales cifrados y filas inmutables.
- Copia al correo del consumidor y aviso al proveedor, por cola.
- Constancia (`ConstanciaReclamacionDto`) que la web muestra e imprime.

## 2 · Alcance

**Entra**
- Módulo `reclamaciones` (`src/modules/reclamaciones/`).
- `POST /api/v1/reclamaciones` (multipart, público).
- Consulta y respuesta de hojas desde el admin (§6.4). Las columnas y la tabla de respuesta ya vienen en la SPEC 03 (§3.2).
- Plantillas de correo de texto (consumidor y proveedor).
- Manejador del evento `reclamacion.registrada` y trabajo de correo.

**No entra**
- `GET /config/proveedor`: lo define la SPEC 07. Aquí solo se lee el proveedor por el puerto público `ConsultaConfiguracion`.
- Feriados: los administra la SPEC 07. Aquí solo se leen.
- Pantalla del admin para la consulta (§6.4): la agrega una spec propia de `ambrosia-admin` (SPEC 20 §13.2). El backend ya ofrece los endpoints.

## 3 · Modelo de datos

### 3.1 Tablas de la SPEC 03 que usa

| Tabla | Uso |
|---|---|
| `reclamaciones` | Una fila por hoja. Inmutable para el rol de la app (`REVOKE UPDATE, DELETE, TRUNCATE`, SPEC 03 §5) |
| `reclamaciones_adjuntos` | Hasta 3 filas por hoja (`archivo_id`, `nombre_original`) |
| `correlativos_reclamacion` | Una fila por año (`anio`, `ultimo`) |
| `archivos` | Imágenes con `proposito = adjunto_reclamacion` (SPEC 02) |
| `eventos_outbox` | Evento `reclamacion.registrada` |
| `feriados`, `configuracion` | Solo lectura, por `ConsultaConfiguracion` (SPEC 07) |

Columnas de `reclamaciones` y su origen:

| Columna | Valor |
|---|---|
| `id` | UUID v7 |
| `numero` | `RC-<anio>-<correlativo con 6 dígitos>` |
| `anio`, `correlativo` | Año de Lima y valor devuelto por el contador |
| `registrada_en` | `reloj.ahora()` (no el `default now()` de la base, para que coincida con la constancia) |
| `plazo_respuesta_hasta` | `sumarDiasHabiles(hoyLima, 15, feriados)` |
| `nombres`, `apellidos` | En claro (la constancia y el correo los usan; no son datos sensibles) |
| `tipo_documento` | En claro |
| `numero_documento_cifrado` | `cifrador.cifrar(numeroDocumento)` |
| `numero_documento_hash` | `cifrador.huella(tipoDocumento + ":" + numeroDocumento.toUpperCase())` |
| `domicilio_cifrado` | `cifrador.cifrar(domicilio)` |
| `telefono_cifrado` | `cifrador.cifrar(telefono)` |
| `correo` | En claro (hace falta para enviar la copia; nunca va a logs) |
| `es_menor` | booleano |
| `representante_cifrado` | Si `esMenor`: `cifrador.cifrar(JSON.stringify({ nombreCompleto, tipoDocumento, numeroDocumento }))`. Si no: `null` aunque llegue (minimización) |
| `bien_tipo`, `pedido_codigo`, `monto_reclamado_centimos`, `bien_descripcion` | De `hoja.bien` |
| `tipo`, `detalle`, `pedido_consumidor` | De `hoja.detalle` |
| `correo_enviado_en` | `null` al crear; lo pone el trabajo de correo (§7.4) |

### 3.2 Proveedor, correo enviado y respuesta (ya en la SPEC 03)

Todo viene en `0001_inicial` de la SPEC 03; esta spec no agrega migración:

1. **Copia del proveedor en la hoja**: `proveedor_razon_social`, `proveedor_ruc` y `proveedor_domicilio` (`NOT NULL`). La hoja identifica al proveedor tal como era el día del registro; si el administrador cambia la razón social después, las hojas viejas no cambian.
2. **Permiso para marcar el correo enviado**: la tabla es inmutable (`REVOKE UPDATE`), pero `GRANT UPDATE (correo_enviado_en)` deja al trabajo de correo escribir solo esa columna. Un `UPDATE reclamaciones SET detalle = ...` falla con `permission denied`.
3. **Inmutabilidad de los adjuntos** y tope del correlativo (`CHECK` 1–999 999 y 0–999 999).
4. **Respuesta del proveedor** en `respuestas_reclamacion` (una por hoja, inmutable salvo `correo_enviado_en`), que usa §6.4.

### 3.3 Índices

| Índice | Consulta |
|---|---|
| `correlativos_reclamacion` PK `anio` | `INSERT ... ON CONFLICT (anio)` |
| `reclamaciones (anio, correlativo)` único | Red de seguridad contra números repetidos |
| `reclamaciones (numero)` único | Búsqueda por número (consulta del admin, §6.4) |
| `reclamaciones_adjuntos (reclamacion_id)` | Adjuntos de una hoja (trabajo de correo y detalle del admin) |
| `reclamaciones (registrada_en DESC)` | Lista del admin, de la más nueva a la más antigua (§6.4) |
| `reclamaciones (plazo_respuesta_hasta)` | Hojas por vencer o vencidas sin respuesta (§6.4) |
| `respuestas_reclamacion` PK `reclamacion_id` | Estado `respondida` de la lista (§6.4) |

No hacen falta más índices: la tabla crece poco (decenas al año).

## 4 · Dominio

`src/modules/reclamaciones/domain/`.

### 4.1 Constantes (copiadas del contrato de la web)

```ts
export const TIPOS_DOCUMENTO = ["dni", "ce", "pasaporte"] as const;
export const TIPOS_BIEN = ["producto", "servicio"] as const;
export const TIPOS_RECLAMACION = ["reclamo", "queja"] as const;
export const MAXIMO_ADJUNTOS_RECLAMACION = 3;
export const DIAS_HABILES_RESPUESTA = 15;
export const PATRON_NUMERO_RECLAMACION = /^RC-\d{4}-\d{6}$/;
export const TIPOS_IMAGEN_ADJUNTO = ["image/png", "image/jpeg", "image/webp"] as const;
export const TAMANO_MAXIMO_ADJUNTO_BYTES = 5 * 1024 * 1024;

export const LIMITES_RECLAMACION = {
  nombre: { minimo: 2, maximo: 80 },
  domicilio: { minimo: 5, maximo: 150 },
  descripcionBien: { minimo: 5, maximo: 300 },
  detalle: { minimo: 20, maximo: 2000 },
  pedidoConsumidor: { minimo: 10, maximo: 1000 },
  montoMaximoCentimos: 100_000_000,
} as const;

export const PATRONES_DOCUMENTO = {
  dni: /^\d{8}$/,
  ce: /^[A-Za-z0-9]{9,12}$/,
  pasaporte: /^[A-Za-z0-9]{6,12}$/,
} as const;

export const PATRON_TEXTO_SEGURO = /^[^<>\p{Cc}]*$/u;
export const PATRON_TEXTO_LARGO = /^[^<>\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]*$/u;
export const PATRON_NOMBRE = /^[\p{L}][\p{L}' .-]*$/u;
export const PATRON_NOMBRE_ARCHIVO = /^[^<>\p{Cc}/\\]*$/u;
export const PATRON_TELEFONO = /^9\d{8}$/;
export const PATRON_PEDIDO = /^AM-\d{4,8}$/;
```

`PATRON_TEXTO_LARGO` admite saltos de línea y tabulaciones (detalle y pedido del consumidor); `PATRON_TEXTO_SEGURO` no.

### 4.2 Objetos de valor y funciones puras

| Archivo | Contenido |
|---|---|
| `numero-reclamacion.vo.ts` | `NumeroReclamacion.crear(anio, correlativo)`: exige `anio` de 4 dígitos y `1 ≤ correlativo ≤ 999 999`; valor `RC-${anio}-${String(correlativo).padStart(6, "0")}`. Fuera de rango → `ErrorReglaNegocio` |
| `documento.vo.ts` | `Documento.crear(tipo, numero)`: valida con `PATRONES_DOCUMENTO[tipo]`; si falla → `ErrorValidacion` con el mensaje "Número de documento inválido." |
| `plazo-respuesta.ts` | `plazoRespuesta(dia: DiaLima, feriados: Set<string>): DiaLima` = `sumarDiasHabiles(dia, 15, feriados)` (SPEC 02). Cuenta desde el día siguiente al registro, solo lunes a viernes que no son feriado |
| `enmascarar.ts` | `enmascararFinal(texto, visibles = 3)`: `"12345678"` → `"*****678"`; `"987654321"` → `"******321"`. Solo para correos |
| `hoja-reclamacion.entity.ts` | Agregado `HojaReclamacion` con `crear(datos)` (valida invariantes y registra `reclamacion.registrada`) y `restaurar()` |

### 4.3 Invariantes del agregado

1. Si `consumidor.esMenor` es `true`, `representante` es obligatorio: si falta → `ErrorValidacion` en `consumidor.representante` con "Los datos del representante son obligatorios.".
2. Si `esMenor` es `false`, el representante se descarta.
3. El documento del consumidor y el del representante cumplen el patrón de su tipo.
4. `adjuntos.length ≤ 3`.
5. `declaraciones.datosVerdaderos` y `declaraciones.aceptaRespuestaPorCorreo` son `true`.
6. `numero` coincide con `PATRON_NUMERO_RECLAMACION`.

### 4.4 Errores

| Clase | `codigo` | HTTP | Mensaje |
|---|---|---|---|
| `ErrorValidacion` | `VALIDACION` | 422 | Por campo (ver §6.3) |
| `ErrorArchivoInvalido` (SPEC 02) | `ARCHIVO_INVALIDO` | 422 | "Sube una imagen PNG, JPG o WebP de hasta 5 MB." |
| `ErrorReglaNegocio` | `REGLA_NEGOCIO` | 422 | "No pudimos numerar tu reclamo. Llámanos al teléfono de atención." (solo si el correlativo pasa de 999 999) |
| `ErrorDemasiadosIntentos` | `DEMASIADOS_INTENTOS` | 429 | "Enviaste muchas hojas en poco tiempo. Intenta de nuevo más tarde." con `campos.reintentarEn` |
| (guard) | `CSRF_INVALIDO` | 403 | "No pudimos verificar el origen de la petición." |

### 4.5 Eventos

| Tipo | Agregado | `datos` | Lo consume |
|---|---|---|---|
| `reclamacion.registrada` | `reclamacion` | `{ reclamacionId, numero, adjuntos }` (`adjuntos` = cantidad) | `reclamaciones` (encola los dos correos) |
| `reclamacion.respondida` | `reclamacion` | `{ reclamacionId, numero }` | `reclamaciones` (encola el correo de respuesta, §6.4) |

Sin PII en el evento: solo id, número y un entero.

## 5 · Casos de uso

| Caso de uso | Entrada | Pasos | Eventos | Errores |
|---|---|---|---|---|
| `RegistrarReclamacionUseCase` (`application/use-cases/registrar-reclamacion.use-case.ts`) | `{ hoja: HojaReclamacionEntrada, archivos: { nombreCampo, nombreArchivo, tipoDeclarado, datos: Buffer, truncado: boolean }[] }` | Ver §5.1 | `reclamacion.registrada` | 422, 500 |
| `EnviarCorreosReclamacionHandler` (`application/event-handlers/`) | evento `reclamacion.registrada` | Idempotente (SPEC 02 §6.2). Encola `correo.enviar` dos veces: `{ plantilla: "reclamacion.copia-consumidor", recursoId }` con `claveUnica = "reclamacion:<id>:consumidor"` y `{ plantilla: "reclamacion.aviso-proveedor", recursoId }` con `claveUnica = "reclamacion:<id>:proveedor"` | — | — |
| `GenerarCorreoReclamacion` (`application/use-cases/generar-correo-reclamacion.use-case.ts`) | `{ plantilla, recursoId }` | Ver §7.4 | — | reintento de cola |

### 5.1 Pasos de `RegistrarReclamacionUseCase`

El orden busca que el bloqueo del contador dure lo mínimo: todo lo lento (validación, archivos, cifrado, lecturas) va **antes** de abrir la transacción.

1. **Validar archivos sin guardarlos**:
   - Cantidad de partes `adjuntos` = `hoja.adjuntos.length`; si no → 422 `VALIDACION` en `adjuntos` "Los adjuntos no coinciden con los archivos enviados.".
   - Más de 3 → 422 `VALIDACION` en `adjuntos` "Puedes adjuntar hasta 3 imágenes.".
   - Para cada archivo, en el orden recibido: `truncado` (pasó 5 MB) → 422 `ARCHIVO_INVALIDO`; tipo por firma (`file-type`) fuera de PNG/JPEG/WebP → 422 `ARCHIVO_INVALIDO`; `datos.length !== hoja.adjuntos[i].tamanoBytes` → 422 `VALIDACION` en `adjuntos.<i>.tamanoBytes`. El tipo declarado no manda: manda la firma.
2. **Leer** en paralelo (`Promise.all`): `consultaConfiguracion.proveedor()` y `consultaConfiguracion.feriadosDelAnio(anio)` y `feriadosDelAnio(anio + 1)` (con caché, SPEC 07). Se leen dos años porque 15 días hábiles desde diciembre cruzan al año siguiente.
3. **Fechar**: `ahora = reloj.ahora()`, `dia = reloj.hoyLima()`, `anio = reloj.anioLima()`, `plazo = plazoRespuesta(dia, feriados)`.
4. **Crear el agregado** sin número (valida §4.3).
5. **Cifrar** documento, domicilio, teléfono y representante; calcular la huella del documento.
6. **Guardar las imágenes** con el puerto público `RecepcionImagenes.recibir` del módulo `archivos` (SPEC 02 §5.1, propósito `adjunto_reclamacion`), una tras otra. Devuelve `archivoId` por imagen. Las imágenes quedan `pendiente` y `imagenes.procesar` las pasa a WebP sin EXIF.
7. **Transacción** (`UnidadDeTrabajo`, `ReadCommitted`):
   1. `correlativo = await repositorio.siguienteCorrelativo(anio, tx)` (§7.1).
   2. `numero = NumeroReclamacion.crear(anio, correlativo)`.
   3. `repositorio.insertar(hoja, tx)` con la copia del proveedor.
   4. `repositorio.insertarAdjuntos(adjuntos, tx)`.
   5. `outbox.agregar([reclamacion.registrada], tx)`.
8. **Responder** la constancia (§6.2).

Si la transacción falla (cualquier error en 7), el incremento del contador se revierte con ella y las imágenes del paso 6 quedan huérfanas en `archivos`; las borra `limpieza.diaria` (SPEC 02). La petición responde 500 y el consumidor puede reenviar.

### 5.2 Decisión: correlativo sin huecos

**Se usa una fila contador bloqueada dentro de la transacción, no una secuencia.** El `UPDATE` del contador es transaccional:

- Si la transacción confirma, el número queda usado para siempre.
- Si se revierte, el incremento también se revierte y el siguiente registro recibe el mismo número. Ese número nunca se entregó a nadie (no hubo constancia ni correo), así que "reutilizarlo" no es reutilizar un número emitido.
- Dos registros simultáneos del mismo año se ordenan solos: el segundo espera el bloqueo de la fila hasta que el primero confirme y luego lee el valor nuevo (en `ReadCommitted`, `ON CONFLICT DO UPDATE` vuelve a evaluar sobre la última versión confirmada).
- El primer registro del año inserta la fila con `ultimo = 1`. Si dos llegan a la vez, uno inserta y el otro cae en el `DO UPDATE` y obtiene 2.

**Justificación legal**: el Código de Protección y Defensa del Consumidor (Ley N.° 29571, art. 150) y el Reglamento del Libro de Reclamaciones (D.S. N.° 011-2011-PCM y sus modificatorias) piden hojas con numeración correlativa. Una secuencia de Postgres deja huecos ante cualquier error, y ante una fiscalización del INDECOPI un número faltante parece una hoja retirada. La fila bloqueada evita los huecos con un costo despreciable: la tabla recibe pocas hojas al día y el bloqueo dura solo el `INSERT` de la hoja y sus adjuntos (< 10 ms), porque todo lo demás se hizo antes de abrir la transacción. El texto final lo confirma el abogado (P5).

## 6 · Endpoints

| Método | Ruta | Roles | Entrada | Salida |
|---|---|---|---|---|
| `POST` | `/api/v1/reclamaciones` | público | `multipart/form-data`: campo `hoja` (JSON de `HojaReclamacionDto`) + 0–3 archivos `adjuntos` | `201 ConstanciaReclamacionDto` |
| `GET` | `/api/v1/config/proveedor` | público | — | `200 ProveedorDto` (**SPEC 07**, solo referencia) |

Decoradores del controlador (`modules/reclamaciones/infrastructure/http/reclamaciones.controller.ts`):

```ts
@Controller("reclamaciones")
export class ReclamacionesController {
  @Post()
  @Publica()
  @SinCsrf()
  @ExigirOrigen()
  @Throttle({ default: { limit: 5, ttl: 3_600_000 } })
  @HttpCode(201)
  async registrar(@Req() peticion: FastifyRequest): Promise<ConstanciaReclamacionDto> {
    const entrada = await this.lectorMultipart.leer(peticion);
    const constancia = await this.registrar.ejecutar(entrada);
    return this.presentador.constancia(constancia);
  }
}
```

- `@SinCsrf()`: no hay cookie de sesión que proteger; la ruta no lee la sesión aunque el navegador envíe cookies. Nunca se asocia la hoja a un cliente.
- `@ExigirOrigen()` (decorador nuevo en `shared/infrastructure/http/decorators/`, usado por un `GuardOrigen`): exige la cabecera `Origin` y que esté en `CORS_ORIGENES`. Falta o no coincide → 403 `CSRF_INVALIDO` y evento de seguridad `CSRF_RECHAZADO`. Si la SPEC 02 ya hace esto en `GuardCsrf` para las rutas `@Publica()` sin cookie, se reutiliza y no se crea el decorador.
- Throttle: 5 por hora por IP real (`trustProxy`), como dice el cerebro §7.
- Orden de revisión: origen (403) → frecuencia (429) → multipart y hoja (422) → archivos (422).

### 6.1 Lectura del multipart (`infrastructure/http/lector-multipart-reclamacion.ts`)

- `Content-Type` distinto de `multipart/form-data` → 422 `VALIDACION`, `campos._raiz` "Envía la hoja como formulario multipart.".
- Límites de esta ruta: `files: 3`, `fields: 1`, `fieldSize: 65_536` (la hoja más larga ocupa < 10 KB), `fileSize: ARCHIVOS_MAX_MB × 1 048 576`. Se pasan a `peticion.parts({ limits })`.
- Se recorren todas las partes (`for await`), sin importar el orden. Cada archivo se lee con `toBuffer()`; si `file.truncated`, se marca `truncado: true`.
- Campo distinto de `hoja` o archivo con nombre de campo distinto de `adjuntos` → 422 `VALIDACION`, `campos._raiz` "El formulario tiene campos que no esperamos.".
- Un cuarto archivo hace que `@fastify/multipart` lance `FilesLimitError` → 422 `VALIDACION` en `adjuntos` "Puedes adjuntar hasta 3 imágenes.".
- Falta `hoja` → 422 en `hoja` "Falta la hoja de reclamación.". JSON inválido → 422 en `hoja` "La hoja no tiene un formato válido.".
- La hoja se convierte con `plainToInstance(HojaReclamacionDto, json)` y se valida con el `ValidationPipe` global (`validateOrReject` con las mismas opciones), así los errores salen con la ruta de puntos de siempre.

### 6.2 DTO

**Entrada `HojaReclamacionDto`** (copia exacta de `ambrosia-frontend/src/api/reclamaciones.contrato.ts`). Todos los textos se recortan con `@Transform(recortar)` antes de validar.

| Campo | Tipo | Reglas |
|---|---|---|
| `consumidor.nombres` | string | 2–80, `PATRON_NOMBRE` |
| `consumidor.apellidos` | string | 2–80, `PATRON_NOMBRE` |
| `consumidor.tipoDocumento` | `dni` \| `ce` \| `pasaporte` | enum |
| `consumidor.numeroDocumento` | string | según tipo: `dni` `^\d{8}$`, `ce` `^[A-Za-z0-9]{9,12}$`, `pasaporte` `^[A-Za-z0-9]{6,12}$` |
| `consumidor.domicilio` | string | 5–150, `PATRON_TEXTO_SEGURO` |
| `consumidor.telefono` | string | `^9\d{8}$` |
| `consumidor.correo` | string | correo válido, ≤ 254 |
| `consumidor.esMenor` | boolean | — |
| `consumidor.representante` | objeto opcional | obligatorio si `esMenor` |
| `consumidor.representante.nombreCompleto` | string | 2–160, `PATRON_TEXTO_SEGURO` |
| `consumidor.representante.tipoDocumento` | enum | igual que el consumidor |
| `consumidor.representante.numeroDocumento` | string | según su tipo |
| `bien.tipo` | `producto` \| `servicio` | enum |
| `bien.pedidoCodigo` | string opcional | `^AM-\d{4,8}$`. No se comprueba que exista (la ruta es pública y no debe revelar pedidos) |
| `bien.montoReclamadoCentimos` | entero opcional | 0–100 000 000 |
| `bien.descripcion` | string | 5–300, `PATRON_TEXTO_SEGURO` |
| `detalle.tipo` | `reclamo` \| `queja` | enum |
| `detalle.detalle` | string | 20–2000, `PATRON_TEXTO_LARGO` |
| `detalle.pedidoConsumidor` | string | 10–1000, `PATRON_TEXTO_LARGO` |
| `adjuntos` | arreglo | 0–3 |
| `adjuntos[].nombre` | string | 1–120, `PATRON_NOMBRE_ARCHIVO` |
| `adjuntos[].tipo` | enum | `image/png` \| `image/jpeg` \| `image/webp` |
| `adjuntos[].tamanoBytes` | entero | 1–5 242 880 |
| `declaraciones.datosVerdaderos` | `true` | `@Equals(true)` |
| `declaraciones.aceptaRespuestaPorCorreo` | `true` | `@Equals(true)` |

Clases (class-validator):

```ts
export class RepresentanteDto {
  @Transform(recortar) @IsString() @Length(2, 160) @Matches(PATRON_TEXTO_SEGURO)
  nombreCompleto!: string;

  @IsIn(TIPOS_DOCUMENTO)
  tipoDocumento!: TipoDocumento;

  @Transform(recortar) @IsString() @DocumentoSegunTipo("tipoDocumento")
  numeroDocumento!: string;
}

export class ConsumidorDto {
  @Transform(recortar) @IsString() @Length(2, 80) @Matches(PATRON_NOMBRE)
  nombres!: string;

  @Transform(recortar) @IsString() @Length(2, 80) @Matches(PATRON_NOMBRE)
  apellidos!: string;

  @IsIn(TIPOS_DOCUMENTO)
  tipoDocumento!: TipoDocumento;

  @Transform(recortar) @IsString() @DocumentoSegunTipo("tipoDocumento")
  numeroDocumento!: string;

  @Transform(recortar) @IsString() @Length(5, 150) @Matches(PATRON_TEXTO_SEGURO)
  domicilio!: string;

  @IsString() @Matches(PATRON_TELEFONO)
  telefono!: string;

  @Transform(recortar) @IsEmail() @MaxLength(254)
  correo!: string;

  @IsBoolean()
  esMenor!: boolean;

  @ValidateIf((consumidor: ConsumidorDto) => consumidor.esMenor || consumidor.representante !== undefined)
  @IsDefined({ message: "Los datos del representante son obligatorios." })
  @ValidateNested() @Type(() => RepresentanteDto)
  representante?: RepresentanteDto;
}

export class BienReclamadoDto {
  @IsIn(TIPOS_BIEN)
  tipo!: TipoBien;

  @IsOptional() @IsString() @Matches(PATRON_PEDIDO)
  pedidoCodigo?: string;

  @IsOptional() @IsInt() @Min(0) @Max(100_000_000)
  montoReclamadoCentimos?: number;

  @Transform(recortar) @IsString() @Length(5, 300) @Matches(PATRON_TEXTO_SEGURO)
  descripcion!: string;
}

export class DetalleReclamacionDto {
  @IsIn(TIPOS_RECLAMACION)
  tipo!: TipoReclamacion;

  @Transform(recortar) @IsString() @Length(20, 2000) @Matches(PATRON_TEXTO_LARGO)
  detalle!: string;

  @Transform(recortar) @IsString() @Length(10, 1000) @Matches(PATRON_TEXTO_LARGO)
  pedidoConsumidor!: string;
}

export class AdjuntoReclamacionDto {
  @Transform(recortar) @IsString() @Length(1, 120) @Matches(PATRON_NOMBRE_ARCHIVO)
  nombre!: string;

  @IsIn(TIPOS_IMAGEN_ADJUNTO)
  tipo!: TipoImagenAdjunto;

  @IsInt() @Min(1) @Max(TAMANO_MAXIMO_ADJUNTO_BYTES)
  tamanoBytes!: number;
}

export class DeclaracionesDto {
  @Equals(true)
  datosVerdaderos!: true;

  @Equals(true)
  aceptaRespuestaPorCorreo!: true;
}

export class HojaReclamacionDto {
  @ValidateNested() @Type(() => ConsumidorDto)
  consumidor!: ConsumidorDto;

  @ValidateNested() @Type(() => BienReclamadoDto)
  bien!: BienReclamadoDto;

  @ValidateNested() @Type(() => DetalleReclamacionDto)
  detalle!: DetalleReclamacionDto;

  @IsArray() @ArrayMaxSize(3) @ValidateNested({ each: true }) @Type(() => AdjuntoReclamacionDto)
  adjuntos!: AdjuntoReclamacionDto[];

  @ValidateNested() @Type(() => DeclaracionesDto)
  declaraciones!: DeclaracionesDto;
}
```

- `recortar = ({ value }) => (typeof value === "string" ? value.trim() : value)`.
- `@DocumentoSegunTipo(campoTipo)` es un validador propio (`infrastructure/http/dto/documento-segun-tipo.validator.ts`) que aplica `PATRONES_DOCUMENTO[objeto[campoTipo]]` y responde "Número de documento inválido.".
- El `@ValidateIf` del representante también valida un representante enviado con `esMenor = false` (como el zod de la web, que lo valida si existe); el caso de uso luego lo descarta.

**Salida `ConstanciaReclamacionDto`**:

```ts
ConstanciaReclamacionDto = {
  numero: string;
  registradaEn: string;
  plazoRespuestaHasta: string;
  correoCopia: string;
  resumen: HojaReclamacionDto;
}
```

| Campo | Regla |
|---|---|
| `numero` | `^RC-\d{4}-\d{6}$` |
| `registradaEn` | ISO 8601 de `reloj.ahora()` (`toISOString()`) |
| `plazoRespuestaHasta` | `YYYY-MM-DD` |
| `correoCopia` | `hoja.consumidor.correo` |
| `resumen` | La hoja tal como quedó tras recortar, sin el representante si `esMenor = false`. Es la respuesta a quien la envió, así que lleva los datos en claro |

**`ProveedorDto`** (SPEC 07, referencia): `{ razonSocial ≤ 160, ruc ≤ 20, domicilio ≤ 200, telefonoAtencion ^[0-9 ]{6,20}$, correoAtencion ≤ 254 }`.

### 6.3 Errores de `POST /reclamaciones`

| HTTP | `codigo` | Cuándo | `campos` |
|---|---|---|---|
| 403 | `CSRF_INVALIDO` | Sin `Origin` o con uno que no está en `CORS_ORIGENES` | — |
| 429 | `DEMASIADOS_INTENTOS` | Sexta hoja de la misma IP en una hora | `reintentarEn` |
| 422 | `VALIDACION` | No es multipart, falta `hoja`, JSON inválido, campos extra | `_raiz` o `hoja` |
| 422 | `VALIDACION` | Hoja inválida | rutas de puntos, por ejemplo `consumidor.telefono`, `consumidor.numeroDocumento` ("Número de documento inválido."), `consumidor.representante` ("Los datos del representante son obligatorios."), `declaraciones.datosVerdaderos`, `adjuntos.0.nombre` |
| 422 | `VALIDACION` | Archivos que no cuadran con `hoja.adjuntos` | `adjuntos`, `adjuntos.<i>.tamanoBytes` |
| 422 | `ARCHIVO_INVALIDO` | Firma no PNG/JPEG/WebP o más de 5 MB | `adjuntos.<i>` |
| 422 | `REGLA_NEGOCIO` | Correlativo del año agotado (> 999 999) | — |
| 500 | `INTERNO` | Fallo de base o de almacenamiento | — |

### 6.4 Consulta y respuesta desde el admin

Solo el rol `administrador`. Todas las rutas van con prefijo `/api/v1` y piden CSRF en la mutación. El proveedor necesita esta consulta para cumplir el plazo legal de 15 días hábiles: el correo de aviso (§7.4) ya no es el único canal.

| Método | Ruta | Entrada | Salida |
|---|---|---|---|
| `GET` | `/admin/reclamaciones` | `?estado=pendiente\|vencida\|respondida&pagina=&tamano=` (`tamano` ≤ 50, por defecto 10) | `200 Pagina<ReclamacionResumenDto>` |
| `GET` | `/admin/reclamaciones/{id}` | `id` UUID | `200 ReclamacionDetalleDto` |
| `POST` | `/admin/reclamaciones/{id}/respuesta` | `ResponderReclamacionDto` | `201 ReclamacionDetalleDto` |

```ts
type EstadoReclamacionAdmin = "pendiente" | "vencida" | "respondida";

interface ReclamacionResumenDto {
  id: string;
  numero: string;
  registradaEn: string;
  tipo: "reclamo" | "queja";
  nombreCompleto: string;
  bienTipo: "producto" | "servicio";
  pedidoCodigo: string | null;
  plazoRespuestaHasta: string;
  diasHabilesRestantes: number;
  estado: EstadoReclamacionAdmin;
}

interface ReclamacionDetalleDto extends ReclamacionResumenDto {
  documento: { tipo: string; numero: string };
  domicilio: string;
  telefono: string;
  correo: string;
  esMenor: boolean;
  representante: { nombreCompleto: string; tipoDocumento: string; numeroDocumento: string } | null;
  montoReclamadoCentimos: number | null;
  bienDescripcion: string;
  detalle: string;
  pedidoConsumidor: string;
  adjuntos: { id: string; url: string }[];
  respuesta: { texto: string; respondidaEn: string; respondidaPor: string; correoEnviadoEn: string | null } | null;
}

interface ResponderReclamacionDto {
  respuesta: string;
}
```

**Reglas**

- **Estado**:
  - `respondida` si existe su fila en `respuestas_reclamacion`;
  - si no, `vencida` cuando `hoyLima > plazo_respuesta_hasta`;
  - si no, `pendiente`.
- `diasHabilesRestantes` = días hábiles de hoy al plazo con `contarDiasHabiles(hoy, plazo, feriados)` (función pura nueva en `shared/domain`, inversa de `sumarDiasHabiles`). Es negativo si venció y 0 si está respondida.
- **Lista**: de la más nueva a la más antigua (`registrada_en DESC, id DESC`). La lista no descifra nada: `nombreCompleto` = `nombres + ' ' + apellidos`, que se guardan en claro.
- **Detalle**:
  - Descifra documento, domicilio, teléfono y representante con `CifradorPii`.
  - Registra `RECLAMACION_CONSULTADA` en `eventos_seguridad` (`actorId`, `recursoId`, `ip`), igual que la ficha del cliente de la SPEC 16.
  - Los adjuntos van con `ConsultaArchivos.urlFirmada(archivoId, 300)`.
- **Responder**:
  - `respuesta` de 20 a 4000 caracteres, recortada, sin `<`, `>` ni caracteres de control. Si no cumple → 422 `VALIDACION`, "Escribe una respuesta de 20 a 4000 caracteres.".
  - `INSERT respuestas_reclamacion`. Un segundo intento choca con la PK y sale 409 `CONFLICTO`, "Esta hoja ya fue respondida.".
  - Se puede responder después del plazo: la hoja sigue pendiente de respuesta y queda la fecha real.
  - Auditoría `reclamacion.respondida` y outbox `reclamacion.respondida` (`{ reclamacionId, numero }`), todo en una transacción.
- **Correo**: el manejador de `reclamacion.respondida` encola `correo.enviar` con `{ plantilla: "reclamacion.respuesta", recursoId }`. La plantilla (§7.4) lleva número, fecha y texto de la respuesta al correo del consumidor. `alEnviar` marca `respuestas_reclamacion.correo_enviado_en`.
- **Errores**:
  - 401, 403 `SIN_PERMISO` (cocinero o repartidor) y 422 `VALIDACION`;
  - 404 `NO_ENCONTRADO` si el id no existe o no es UUID;
  - 409 `CONFLICTO` si la hoja ya fue respondida.

**Casos de uso** (con fakes en las pruebas unitarias): `ListarReclamacionesAdminUseCase`, `VerReclamacionAdminUseCase` y `ResponderReclamacionUseCase`. Reciben `RepositorioReclamaciones`, `ConsultaConfiguracion` (feriados), `ConsultaArchivos`, `CifradorPii`, `RegistroSeguridad`, `RegistroAuditoria`, `Outbox`, `UnidadDeTrabajo` y `Reloj`.

**Repositorio** (§7.1, métodos nuevos, todos con `select` explícito y mapeador):
- `listarAdmin({ estado, hoy, skip, take })`: `LEFT JOIN respuestas_reclamacion`, con el filtro por estado escrito en SQL (`r.reclamacion_id IS NULL AND plazo_respuesta_hasta < hoy` para `vencida`), más su `count`.
- `detalle(id)`: la hoja, sus adjuntos y su respuesta, con el nombre del administrador por `ConsultaEquipo.nombres`.
- `responder(id, texto, actorId, tx)`.

**Pruebas**:
- Unitarias:
  - estado y `diasHabilesRestantes` con reloj fijo;
  - respuesta de 19 caracteres → 422;
  - segunda respuesta → 409.
- E2E:
  - cocinero → 403;
  - lista de 2 hojas, una vencida (reloj fijo);
  - el detalle descifra y registra `RECLAMACION_CONSULTADA`;
  - responder → 201 y correo en Mailpit con el número de la hoja.

## 7 · Infraestructura

### 7.1 `PrismaRepositorioReclamaciones` (`infrastructure/persistence/prisma-reclamaciones.repository.ts`)

```ts
async siguienteCorrelativo(anio: number, tx: ContextoTransaccion): Promise<number> {
  const [fila] = await this.cliente(tx).$queryRaw<{ ultimo: number }[]>`
    INSERT INTO correlativos_reclamacion (anio, ultimo)
    VALUES (${anio}, 1)
    ON CONFLICT (anio) DO UPDATE SET ultimo = correlativos_reclamacion.ultimo + 1
    RETURNING ultimo
  `;
  if (fila === undefined) throw new Error("El contador de reclamaciones no devolvió valor.");
  return fila.ultimo;
}

async insertar(hoja: HojaReclamacionPersistible, tx: ContextoTransaccion): Promise<void> {
  await this.cliente(tx).reclamacion.create({
    data: {
      id: hoja.id,
      numero: hoja.numero,
      anio: hoja.anio,
      correlativo: hoja.correlativo,
      registradaEn: hoja.registradaEn,
      plazoRespuestaHasta: hoja.plazoRespuestaHasta,
      nombres: hoja.nombres,
      apellidos: hoja.apellidos,
      tipoDocumento: hoja.tipoDocumento,
      numeroDocumentoCifrado: hoja.numeroDocumentoCifrado,
      numeroDocumentoHash: hoja.numeroDocumentoHash,
      domicilioCifrado: hoja.domicilioCifrado,
      telefonoCifrado: hoja.telefonoCifrado,
      correo: hoja.correo,
      esMenor: hoja.esMenor,
      representanteCifrado: hoja.representanteCifrado,
      bienTipo: hoja.bienTipo,
      pedidoCodigo: hoja.pedidoCodigo,
      montoReclamadoCentimos: hoja.montoReclamadoCentimos,
      bienDescripcion: hoja.bienDescripcion,
      tipo: hoja.tipo,
      detalle: hoja.detalle,
      pedidoConsumidor: hoja.pedidoConsumidor,
      proveedorRazonSocial: hoja.proveedor.razonSocial,
      proveedorRuc: hoja.proveedor.ruc,
      proveedorDomicilio: hoja.proveedor.domicilio,
    },
    select: { id: true },
  });
}

async insertarAdjuntos(adjuntos: AdjuntoPersistible[], tx: ContextoTransaccion): Promise<void> {
  if (adjuntos.length === 0) return;
  await this.cliente(tx).adjuntoReclamacion.createMany({ data: adjuntos });
}

async paraCorreo(id: string): Promise<ReclamacionParaCorreo | null> {
  return this.prisma.reclamacion.findUnique({
    where: { id },
    select: {
      id: true, numero: true, registradaEn: true, plazoRespuestaHasta: true,
      nombres: true, apellidos: true, tipoDocumento: true, numeroDocumentoCifrado: true,
      domicilioCifrado: true, telefonoCifrado: true, correo: true, esMenor: true,
      representanteCifrado: true, bienTipo: true, pedidoCodigo: true,
      montoReclamadoCentimos: true, bienDescripcion: true, tipo: true, detalle: true,
      pedidoConsumidor: true, proveedorRazonSocial: true, proveedorRuc: true,
      proveedorDomicilio: true, correoEnviadoEn: true,
      adjuntos: { select: { archivoId: true, nombreOriginal: true }, orderBy: { id: "asc" } },
    },
  });
}

async marcarCorreoEnviado(id: string, en: Date): Promise<void> {
  await this.prisma.reclamacion.updateMany({
    where: { id, correoEnviadoEn: null },
    data: { correoEnviadoEn: en },
  });
}
```

`this.cliente(tx)` devuelve `tx ?? this.prisma` (SPEC 02 §6.1). `marcarCorreoEnviado` solo toca `correo_enviado_en`, que es la única columna con permiso de `UPDATE` (§3.2). No existe ningún otro método que actualice o borre.

### 7.2 Puertos que usa

| Puerto | Origen | Uso |
|---|---|---|
| `ConsultaConfiguracion` (`CONSULTA_CONFIGURACION`) | público de `configuracion` (SPEC 07) | `proveedor(): Promise<ProveedorDto>` (`{ razonSocial; ruc; domicilio; telefonoAtencion; correoAtencion }`) y `feriadosDelAnio(anio): Promise<Set<string>>`, los dos con caché (`proveedor` 3600 s, `feriados:<anio>` 86 400 s) |
| `RecepcionImagenes` (`RECEPCION_IMAGENES`) | público de `archivos` (SPEC 02 §5.1 y §6.8) | `recibir({ datos, proposito: "adjunto_reclamacion", subidoPor: null }): Promise<{ archivoId; clave }>` |
| `Reloj`, `GeneradorId`, `UnidadDeTrabajo`, `Outbox`, `ColaTrabajos`, `CifradorPii`, `AlmacenArchivos`, `ServicioCorreo`, `RegistroSeguridad` | SPEC 02 | — |

### 7.3 Contenido del trabajo `correo.enviar`

La SPEC 02 crea la cola `correo.enviar` sin fijar su carga. Esta spec la fija así, para que nunca viaje PII en `pgboss.job`:

```ts
interface TrabajoCorreo {
  plantilla: string;
  recursoId: string;
}
```

- El trabajador de `correo.enviar` (SPEC 02) busca la plantilla en un registro `RegistroPlantillasCorreo` (`Map<plantilla, GeneradorCorreo>`) donde cada módulo registra las suyas al iniciar.
- `GeneradorCorreo.generar(recursoId): Promise<{ para; asunto; texto; adjuntos? } | null>`. `null` = no enviar (recurso borrado o ya enviado).
- Después de enviar, llama a `GeneradorCorreo.alEnviar?(recursoId)`.
- Reintentos: 5 con espera exponencial (SPEC 02). Tras el quinto fallo pasa a `correo.enviar.fallidos` y se registra `warn` con la plantilla y el `recursoId`.

Esta carga es la que fija la SPEC 02 §5 para `correo.enviar` en todo el backend.

### 7.4 Plantillas (`infrastructure/correo/`)

`GeneradorCorreoReclamacion` registra tres plantillas: las dos de la hoja y `reclamacion.respuesta` (§6.4: para `reclamacion.correo`, asunto "Respuesta a tu hoja de reclamación <numero>", cuerpo con el número, la fecha de la respuesta y su texto; `generar` devuelve `null` si `respuestas_reclamacion.correo_enviado_en` ya tiene valor). Solo texto plano: nunca HTML, porque la hoja trae texto libre del consumidor. El asunto no lleva texto del consumidor (evita inyección de cabeceras).

**`reclamacion.copia-consumidor`**
- `para`: `reclamacion.correo`.
- `generar` devuelve `null` si `correoEnviadoEn` ya tiene valor (reintento tras un envío correcto).
- `alEnviar`: `marcarCorreoEnviado(id, reloj.ahora())`.
- Documento, teléfono y documento del representante van **enmascarados** (`*****678`). El consumidor ya los conoce y el correo no es un canal cifrado.
- Sin archivos adjuntos (el consumidor ya los tiene).

```text
Asunto: Copia de tu {reclamo|queja} {numero} · Libro de Reclamaciones de Ambrosía

Hola, {nombres}:

Registramos tu hoja del Libro de Reclamaciones. Esta es tu copia.

Número: {numero}
Fecha de registro: {registradaEn en America/Lima, dd/MM/yyyy HH:mm}
Plazo máximo de respuesta: {plazoRespuestaHasta en dd/MM/yyyy} (15 días hábiles)

PROVEEDOR
{proveedorRazonSocial} · RUC {proveedorRuc}
{proveedorDomicilio}

1. IDENTIFICACIÓN DEL CONSUMIDOR
Nombre: {nombres} {apellidos}
Documento: {DNI|CE|Pasaporte} {documento enmascarado}
Domicilio: {domicilio}
Teléfono: {teléfono enmascarado}
Correo: {correo}
{si esMenor: Representante: {nombreCompleto} · {tipo} {documento enmascarado}}

2. IDENTIFICACIÓN DEL BIEN CONTRATADO
Tipo: {Producto|Servicio}
Pedido: {pedidoCodigo o "No indicado"}
Monto reclamado: {S/ 22.90 o "No indicado"}
Descripción: {bienDescripcion}

3. DETALLE DE LA RECLAMACIÓN
Tipo: {Reclamo|Queja}
Detalle: {detalle}
Pedido del consumidor: {pedidoConsumidor}
Imágenes adjuntas: {cantidad}

Te responderemos a este correo dentro del plazo indicado.

Reclamo: disconformidad relacionada con los productos o servicios.
Queja: disconformidad no relacionada con los productos o servicios, o malestar respecto a la atención al público.
La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el INDECOPI.

Ambrosía
{telefonoAtencion} · {correoAtencion}
```

**`reclamacion.aviso-proveedor`**
- `para`: `configuracion.correo_atencion` (por `ConsultaConfiguracion`).
- Lleva los datos **completos descifrados**: hoy es el único canal por el que el proveedor puede leer y responder la hoja (no hay consulta interna).
- Adjunta las imágenes procesadas (`.webp`) leídas con `AlmacenArchivos.leer(clave)`. Si alguna sigue `pendiente`, `generar` lanza `ErrorArchivoPendiente` y la cola reintenta más tarde.
- No toca `correo_enviado_en`.

```text
Asunto: Nueva hoja {numero} ({Reclamo|Queja}) · responder antes del {plazo en dd/MM/yyyy}

Se registró una hoja en el Libro de Reclamaciones.

Número: {numero}
Registrada: {dd/MM/yyyy HH:mm, hora de Lima}
Responder antes del: {dd/MM/yyyy}

CONSUMIDOR
{nombres} {apellidos}
{tipoDocumento} {numeroDocumento}
Domicilio: {domicilio}
Teléfono: {telefono}
Correo: {correo}
{si esMenor: Representante: {nombreCompleto} · {tipo} {numero}}

BIEN
{Producto|Servicio} · Pedido {pedidoCodigo o "No indicado"} · Monto {S/ … o "No indicado"}
{bienDescripcion}

{RECLAMO|QUEJA}
{detalle}

Pedido del consumidor:
{pedidoConsumidor}

Imágenes adjuntas: {cantidad} (van en este correo)

La respuesta se envía al correo del consumidor. Este correo contiene datos personales protegidos por la Ley N.° 29733: no lo reenvíes fuera del equipo.
```

**Ya en la SPEC 02 §5**: `ServicioCorreo.enviar` acepta además `adjuntos?: { nombre: string; tipo: string; datos: Buffer }[]` (expandir, opcional). El adaptador SMTP lo pasa a `nodemailer` como `attachments`. Con 3 WebP de 1600 px (≈ 300 KB cada uno) el correo queda por debajo de 2 MB.

### 7.5 Módulo Nest (`infrastructure/reclamaciones.module.ts`)

- Importa `ConfiguracionModule` (exporta `CONSULTA_CONFIGURACION`), `ArchivosModule` (exporta `RECEPCION_IMAGENES`) y los compartidos.
- Proveedores: `REPOSITORIO_RECLAMACIONES` → `PrismaRepositorioReclamaciones`; `RegistrarReclamacionUseCase` y `GenerarCorreoReclamacion` con `useFactory`.
- Al iniciar (`onModuleInit`):
  - Suscribe `EnviarCorreosReclamacionHandler` al evento `reclamacion.registrada` (`ColaEventos.suscribir`).
  - Registra las dos plantillas en `RegistroPlantillasCorreo`.
- Controlador: `ReclamacionesController`.

### 7.6 Caché

No cachea nada propio. Usa la caché de `ConsultaConfiguracion` para proveedor y feriados.

## 8 · Rendimiento

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 07 | Colas | Correos y re-codificación de imágenes fuera de la petición (outbox → `correo.enviar`; `imagenes.procesar`) | e2e: con SMTP detenido, `POST` responde 201 en < 500 ms; el correo llega al volver Mailpit |
| 10 | Caché | Proveedor y feriados desde la caché de la SPEC 07 | Contador de consultas (SPEC 18): la segunda hoja no lee `configuracion` ni `feriados` |
| 12 | Tiempos límite | SMTP con `connectionTimeout: 10_000` y `socketTimeout: 20_000` en el trabajo, nunca en la petición | Prueba con un SMTP que no responde: el trabajo falla y reintenta; la petición no espera |
| 16 | Paralelo | Proveedor y feriados de dos años con `Promise.all` | Traza OTel |
| 24 | Columnas | `select` exacto en `paraCorreo`; `insertar` devuelve solo `id` | Revisión del repositorio |
| — | Bloqueo corto | Todo lo lento antes de la transacción; el bloqueo del contador dura < 10 ms | Integración: 20 hojas concurrentes terminan en < 2 s |

## 9 · Seguridad

- **Sin sesión, pero no abierta**: `Origin` obligatorio y permitido, throttle 5/hora por IP, límites de multipart estrictos.
- **No revela nada**: no comprueba que `pedidoCodigo` exista ni devuelve datos de otras hojas.
- **Validación** completa con las mismas reglas y regex del contrato de la web; textos sin `<`, `>` ni caracteres de control.
- **Archivos**: tipo por firma, tamaño máximo, nombre generado por el servidor, re-codificados a WebP sin EXIF ni GPS. El nombre original solo se guarda como texto (`nombre_original`) y nunca se usa como ruta. Los adjuntos se sirven solo con URL firmada (SPEC 02).
- **PII (Ley N.° 29733)**:
  - Cifrados con AES-256-GCM: documento, domicilio, teléfono y representante.
  - `numero_documento_hash` (HMAC) para búsquedas exactas futuras sin descifrar.
  - Pino redacta `numeroDocumento`, `telefono`, `correo` y además `domicilio` y `representante` (se agregan a la lista de `redact` de la SPEC 02).
  - Sin PII en el evento del outbox ni en la carga de `correo.enviar`.
- **Inmutabilidad**: `REVOKE UPDATE, DELETE, TRUNCATE` sobre `reclamaciones` y `reclamaciones_adjuntos`; solo `correo_enviado_en` es actualizable. La anonimización por derecho de supresión no aplica mientras dure la obligación legal de conservar la hoja; después la hace el DBA con el rol propietario (§13).
- **Correos**: solo texto plano; asunto sin texto del consumidor.

## 10 · Uso en las webs

### 10.1 Qué consume cada endpoint

| Endpoint | Archivo de `ambrosia-frontend` |
|---|---|
| `POST /reclamaciones` | `src/modulos/legal/infraestructura/mocks/repositorio-reclamaciones-mock.ts` (`registrar`) → nuevo `infraestructura/http/repositorio-reclamaciones-http.ts` |
| `GET /config/proveedor` | mismo repositorio (`obtenerProveedor`), endpoint de la SPEC 07 |

El admin no consume nada de esta spec.

### 10.2 `// TODO:` que se resuelven (la conexión real se hace en la SPEC 19)

| Archivo:línea | Texto | Resolución |
|---|---|---|
| `ambrosia-frontend/src/mock-server/handlers/reclamaciones.ts:34` | `// TODO: el backend guardará las imágenes adjuntas (multipart/form-data) y enviará la copia al correo del consumidor (SPEC 16).` | Lo hace este backend (§5.1 paso 6 y §7.4). El archivo desaparece al borrar `src/mock-server/` en la SPEC 19 |
| `ambrosia-frontend/src/modulos/legal/infraestructura/fabrica-repositorio-reclamaciones.ts:6` | `// TODO: devolver crearRepositorioReclamacionesHttp() (POST /reclamaciones en multipart/form-data con las imágenes y GET /config/proveedor) cuando USAR_MOCKS sea false (SPEC 16).` | La fábrica devuelve `crearRepositorioReclamacionesHttp()` |

### 10.3 Cambios que necesita la web del cliente (SPEC 19)

- **El puerto no lleva los archivos**: hoy `RepositorioReclamaciones.registrar(hoja, adjuntos: AdjuntoReclamacion[])` recibe solo los metadatos (`nombre`, `tipo`, `tamanoBytes`); el `File` se pierde en el dominio. La SPEC 19 debe pasar también el binario (por ejemplo `adjuntos: { metadatos: AdjuntoReclamacion; archivo: Blob }[]`) para que el adaptador `http/` arme el `FormData`.
- `FormData`: `hoja` = `JSON.stringify(aHojaReclamacionDto(...))` y un `adjuntos` por archivo, en el mismo orden que `hoja.adjuntos`.
- Cabeceras: sin `X-CSRF-Token` (la ruta es `@SinCsrf`); `credentials: "omit"` (la ruta no usa sesión). El navegador agrega `Origin` solo.
- El mapeador `aConstancia` ya valida la respuesta con `esquemaConstanciaReclamacionDto`; no cambia.
- Errores nuevos que la pantalla debe mostrar: 429 (aviso con el texto del servidor) y 422 `ARCHIVO_INVALIDO` en el campo de adjuntos.
- `TAMANO_MAXIMO_COMPROBANTE_BYTES` (5 × 1024 × 1024) coincide con `ARCHIVOS_MAX_MB=5` solo si el backend usa MiB (1 048 576 bytes por MB). La SPEC 02 debe calcularlo así.

## 11 · Pruebas

Hoja de referencia: la misma `hojaValida()` de `ambrosia-frontend/src/mock-server/tests/handlers/reclamaciones.test.ts` (Carlos Ramírez, DNI 12345678, teléfono 987654321, AM-1024, 2 290 céntimos, un adjunto `foto.jpg` de 200 000 bytes).

### 11.1 Unitarias

- `NumeroReclamacion.crear(2026, 1)` = `RC-2026-000001`; `(2026, 999999)` = `RC-2026-999999`; `(2026, 1000000)` → `ErrorReglaNegocio`.
- `plazoRespuesta("2026-11-09", feriados2026)` = `2026-11-30`.
- `plazoRespuesta("2026-12-01", feriados2026)` = `2026-12-24` (salta el 8 y el 9 de diciembre).
- `plazoRespuesta("2026-12-18", feriados2026 ∪ feriados2027)` = `2027-01-12` (salta el 25-dic y el 1-ene). Sin los feriados de 2027 cargados da `2027-01-11`: más temprano, así que el error favorece al consumidor.
- Registro en sábado `2026-11-14` → cuenta desde el lunes 16: `2026-12-04`.
- `enmascararFinal("12345678")` = `*****678`.
- Agregado: menor sin representante → error en `consumidor.representante`; mayor con representante → el representante se descarta.
- `RegistrarReclamacionUseCase` con fakes:
  - Archivo con firma de `.exe` → `ARCHIVO_INVALIDO` y **no** llama a `RecepcionImagenes` ni abre transacción.
  - `hoja.adjuntos` con 1 elemento y 2 archivos → 422 en `adjuntos`.
  - Fallo en `insertarAdjuntos` → la transacción se revierte, el contador fake vuelve a su valor y no se agrega evento al outbox.
  - Reloj `2026-12-31T22:00:00-05:00` (UTC 2027-01-01T03:00) → `anio 2026`.

### 11.2 Integración (Testcontainers)

- `siguienteCorrelativo`: 50 llamadas concurrentes, cada una en su transacción → `1..50`, sin repetidos ni huecos.
- 20 transacciones concurrentes de las que 5 lanzan error después de pedir número → las 15 confirmadas tienen `1..15` sin huecos.
- Año nuevo: primera llamada con `2027` → 1; la siguiente con `2026` continúa el contador de 2026.
- Como `ambrosia_app`:
  - `UPDATE reclamaciones SET detalle = 'x'` → `permission denied`.
  - `UPDATE reclamaciones SET correo_enviado_en = now()` → permitido.
  - `DELETE FROM reclamaciones_adjuntos` → `permission denied`.
- `numero_documento_cifrado` empieza con `v1:` y no contiene `12345678`.

### 11.3 E2E (`test/e2e/reclamaciones.e2e-spec.ts`, Mailpit en Testcontainers)

| Caso | Esperado |
|---|---|
| Reloj `2026-11-09T15:00:00Z`, hoja válida + `foto.jpg` real | 201; `numero RC-2026-000001`, `registradaEn 2026-11-09T15:00:00.000Z`, `plazoRespuestaHasta 2026-11-30`, `correoCopia carlos.ramirez@gmail.com`; la respuesta pasa `esquemaConstanciaReclamacionDto` |
| Segunda hoja | `RC-2026-000002` |
| Reloj `2026-12-01T14:00:00Z` | `plazoRespuestaHasta 2026-12-24` |
| Reloj `2027-01-04T15:00:00Z` | `RC-2027-000001` |
| Sin `Origin` | 403 `CSRF_INVALIDO` |
| `Origin: https://malo.example` | 403 |
| Sexta hoja en la misma hora | 429 `DEMASIADOS_INTENTOS` con `campos.reintentarEn` |
| `numeroDocumento "123"` y `telefono "12345"` | 422 `VALIDACION`; `campos` contiene `consumidor.numeroDocumento` y `consumidor.telefono` |
| `esMenor: true` sin representante | 422; `campos["consumidor.representante"]` = "Los datos del representante son obligatorios." |
| `declaraciones.datosVerdaderos: false` | 422 en `declaraciones.datosVerdaderos` |
| 4 archivos | 422 en `adjuntos` |
| `.exe` renombrado a `.png` | 422 `ARCHIVO_INVALIDO` |
| Imagen de 6 MB | 422 `ARCHIVO_INVALIDO` |
| Cuerpo JSON en lugar de multipart | 422, `campos._raiz` |
| Correos | Mailpit recibe 2: uno a `carlos.ramirez@gmail.com` con asunto "Copia de tu reclamo RC-2026-000001 · Libro de Reclamaciones de Ambrosía" y el documento `*****678`; otro a `atencion@ambrosia.pe` con el DNI completo y 1 adjunto `.webp` |
| Tras el correo | `correo_enviado_en` no es `null` |
| Logs (Pino en memoria) | no contienen `12345678`, `987654321` ni el domicilio |

## 12 · Criterios de aceptación

1. `POST /api/v1/reclamaciones` registra sin sesión y devuelve una constancia válida contra el contrato de la web.
2. El número es `RC-AAAA-NNNNNN` con el año de Lima, correlativo por año, sin huecos ni repetidos bajo concurrencia y aunque una transacción falle.
3. `plazoRespuestaHasta` = registro + 15 días hábiles con los feriados de la base (casos de §11.1).
4. Documento, domicilio, teléfono y representante están cifrados en la base.
5. Las filas de `reclamaciones` y `reclamaciones_adjuntos` no se pueden modificar ni borrar con el rol de la app, salvo `correo_enviado_en`.
6. El consumidor recibe su copia y el proveedor su aviso con adjuntos, sin que la petición espere al correo.
7. Origen, frecuencia, hoja y archivos se rechazan con los códigos de §6.3.
8. Las columnas `proveedor_*`, los permisos por columna y `respuestas_reclamacion` existen tal como los define la SPEC 03 `0001_inicial`.
9. `pnpm verificar`, integración y e2e en verde; cobertura ≥ 90 % en `domain` y `application`.

## 13 · Supuestos y pendientes

- **Decisión**: correlativo con fila bloqueada y sin huecos (§5.2), no con secuencia.
- **Decisión**: la hoja guarda una copia del proveedor (columnas `proveedor_*` de la SPEC 03) para que no cambie si cambia la configuración.
- **Decisión**: el correo al consumidor enmascara documento y teléfono; el del proveedor va completo y con adjuntos porque hoy es el único canal de atención. El abogado (P5) confirma ambos textos.
- **Decisión**: la carga de `correo.enviar` es `{ plantilla, recursoId }` (§7.3); `ServicioCorreo` acepta `adjuntos` opcionales (cambio a la SPEC 02).
- **Decisión**: un representante enviado con `esMenor = false` se valida pero no se guarda.
- **Decisión**: no se guarda la IP del consumidor en la hoja (minimización); solo la usa el throttle, que guarda su HMAC y no la IP (SPEC 02 §6.4).
- El puerto público `RecepcionImagenes` de `archivos` (SPEC 02 §5.1) expone el caso de uso `RecibirImagen` de la SPEC 02 §6.8.
- **Supuesto**: los feriados del año siguiente pueden no estar cargados en diciembre; entonces el plazo sale antes (favorece al consumidor). La SPEC 07 debería avisar al administrador si faltan los del año siguiente.
- **Decidido · consulta interna del admin**: entra en v1 (§6.4): lista, detalle descifrado con auditoría, adjuntos con URL firmada, respuesta con fecha y correo al consumidor. Las alertas de plazo por vencer las muestra el estado `vencida` y `diasHabilesRestantes`; no hay aviso por correo en v1.
- **Pendiente · conservación**: el reglamento pide conservar las hojas un tiempo mínimo (a confirmar con P5; se asume 2 años). Después, la anonimización la hace el DBA con el rol propietario.
- **Decidido**: el throttle vive en `limites_frecuencia` de Postgres (SPEC 02 §6.4, SPEC 03), así que el límite de 5/hora se comparte entre instancias.
