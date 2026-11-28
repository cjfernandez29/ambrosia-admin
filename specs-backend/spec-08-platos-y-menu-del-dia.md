# SPEC 08 · Platos, categorías y menú del día (admin)

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01, 02, 03, 04, 06, 07 · Cerebro: §3.3 (módulo `catalogo`), §4, §6, §7 (archivos), §8 (#05, #07, #08, #10, #17, #24)

## 1 · Objetivo

Construir la parte de administración del módulo `catalogo`:

- Catálogo de platos con su composición por 100 g o 100 ml (proteína, carbohidratos y grasa), kcal calculadas por el servidor, precio, porción fija opcional y **foto subida por el administrador**.
- Categorías de plato: las 4 base fijas y las que crea el administrador.
- Menú del día por secciones (una por categoría), con disponibilidad por plato.
- Puerto público `ConsultaCatalogo`, que la SPEC 12 usa para armar el menú de la web del cliente.

El catálogo **no tiene ingredientes ni alérgenos**. El icono de la web del cliente sale de la categoría y `tinte` desaparece (SPEC 12 y 19).

## 2 · Alcance

**Entra**
- `/admin/platos*`, incluida la foto (`PUT` y `DELETE /admin/platos/{id}/foto`).
- `/admin/categorias-plato*`.
- `/admin/menu-del-dia*`.
- Evento `menu.cambiado` e invalidación de la caché `menu:`.
- Evento `archivo.descartado` para borrar fotos reemplazadas.
- Puerto público `application/public/consulta-catalogo.ts`.

**No entra**
- `GET /menu/del-dia`, `GET /menu/platos/{id}` y `POST /menu/platos/{id}/porcion` de la web del cliente: SPEC 12.
- Procesar la imagen (sharp, WebP, variante `@480`): ya lo hace el trabajo `imagenes.procesar` de la SPEC 02.
- Pantallas del admin (subir foto, ver miniatura): SPEC 20.

## 3 · Modelo de datos

Tablas de la SPEC 03, sin cambios de esquema:

| Tabla | Uso |
|---|---|
| `categorias_plato` | `id` (slug), `nombre`, `nombre_clave` (único), `unidad`, `base`, `orden`, `creada_en` |
| `platos` | `id` (UUID v7), `codigo` (único, `PLA001`), `nombre`, `nombre_clave`, `categoria_id`, `servicio`, `unidad` (copia de la categoría), `precio_centimos`, `porcion_fija`, `proteina_g`, `carbohidratos_g`, `grasa_g` (`Decimal(4,1)`), `kcal`, `foto_archivo_id`, `foto_clave`, `eliminado_en` |
| `menus_dia_platos` | PK `(dia, plato_id)`, `categoria_id`, `activo`, `orden`, `agregado_en`, `agregado_por_id` |
| `archivos` | Solo por el puerto público del módulo `archivos` (estado de la foto) |
| `auditoria`, `eventos_outbox` | Auditoría y eventos |

SQL ya creado en la SPEC 03 §5 que se usa aquí:
- `plato_codigo_seq` para el código `PLA` + 3 dígitos.
- `platos_categoria_nombre_vivo_uq`: nombre único por categoría entre los platos no eliminados.
- `platos_precio`, `platos_macros` y `platos_porcion` como última barrera.

Índices que se usan (SPEC 03 §6): `platos (categoria_id, codigo)`, `platos (nombre_clave)`, `menus_dia_platos (dia, categoria_id, orden)` y `menus_dia_platos (plato_id, dia)`.

## 4 · Dominio (`src/modules/catalogo/domain`)

### 4.1 Objetos de valor

| Archivo | Regla |
|---|---|
| `value-objects/id-categoria.vo.ts` | `^[a-z0-9-]{1,64}$`. `slugDe(nombre)`: `normalizarClave(nombre)`, todo lo que no sea `[a-z0-9]` → `-`, sin guiones al inicio ni al final, cortado a 64 |
| `value-objects/codigo-plato.vo.ts` | `PLA` + al menos 3 dígitos (`^PLA\d{3,}$`). `desdeNumero(n)` = `PLA` + `n` con ceros a la izquierda hasta 3 cifras (`1` → `PLA001`, `1000` → `PLA1000`) |
| `value-objects/gramos-macro.vo.ts` | Número de 0 a 100 con un decimal como máximo. Se valida con `Math.abs(Math.round(v * 10) - v * 10) < 1e-9` (no con `Number.isInteger(v * 10)`, que falla con `1.1`) |
| `value-objects/composicion-por-100.vo.ts` | `proteinaG`, `carbohidratosG`, `grasaG` (`GramosMacro`), con suma ≤ 100. Calcula los totales (§4.2) |
| `value-objects/porcion-fija.vo.ts` | `null` o entero 1–5000 en la unidad de la categoría |
| `value-objects/unidad-porcion.vo.ts` | `"g" \| "ml"` |

### 4.2 Kcal (servicio puro `services/calcular-totales-plato.ts`)

```ts
proteinaKcal = Math.round(proteinaG * 4)
carbohidratosKcal = Math.round(carbohidratosG * 4)
grasaKcal = Math.round(grasaG * 9)
kcal = proteinaKcal + carbohidratosKcal + grasaKcal
```

Ejemplos de la semilla:

| Plato | P / C / G por 100 | proteinaKcal / carbohidratosKcal / grasaKcal | kcal |
|---|---|---|---|
| Seco de pollo | 15.4 / 8 / 4.9 | 62 / 32 / 44 | 138 |
| Lomo saltado | 11.6 / 7.4 / 3.3 | 46 / 30 / 30 | 106 |
| Arroz blanco | 3 / 28 / 0 | 12 / 112 / 0 | 124 |
| Ensalada mediana | 1 / 3.3 / 0 | 4 / 13 / 0 | 17 |

`kcal` se guarda en la columna `platos.kcal`; los otros tres se recalculan al leer (son baratos y siempre coinciden).

### 4.3 Entidades

**`entities/categoria-plato.ts`**
- `id`, `nombre` (2–40), `nombreClave`, `unidad`, `base`, `orden`.
- `renombrar(nombre)`.
- `cambiarUnidad(unidad, tienePlatosVivos)`: si es base o tiene platos vivos → `ErrorUnidadFija`.
- `puedeEliminarse(tienePlatosVivos)`: base → `ErrorCategoriaBase`; con platos vivos → `ErrorCategoriaConPlatos`.

**`entities/plato.ts`** (agregado)
- `id`, `codigo`, `nombre` (2–80), `nombreClave`, `categoriaId`, `servicio = "almuerzo"`, `unidad`, `precioCentimos` (1–100 000), `porcionFija`, `composicion`, `kcal`, `foto: { archivoId, clave } | null`, `eliminadoEn`.
- `static crear(datos, codigo, unidadCategoria)` y `editar(datos, unidadCategoria)`: copian la unidad de la categoría y recalculan `kcal`.
- `cambiarFoto(archivoId, clave)`: devuelve el archivo anterior (o `null`) y registra `archivo.descartado` si había uno.
- `quitarFoto()`: igual.
- `eliminar(ahora)`: pone `eliminadoEn`.
- `precioCentimos` es por 100 g o 100 ml; si `porcionFija` no es `null`, es el precio **de la porción**.

**`entities/menu-del-dia.ts`**
- `dia` (`DiaLima`) y entradas `{ platoId, categoriaId, activo, orden }`.
- `agregar(plato, seccion)`: la categoría del plato debe ser la de la sección; sin repetidos; máximo 30 por sección; `activo = true`; `orden` = último + 1.
- `quitar(platoId, seccion)` y `cambiarDisponibilidad(platoId, seccion, activo)`: el plato debe estar en esa sección.

### 4.4 Notas de sección (`services/info-seccion-menu.ts`)

Se copian de `ambrosia-admin/src/mock-server/reglas/secciones-menu.ts`:

| Sección | Nota |
|---|---|
| `plato` | "Platos de fondo y cremas que se ofrecen hoy. Precio por 100 g." |
| `carbohidrato` | "Acompañamientos que el cliente combina con su plato. Precio por 100 g." |
| `ensalada` | "Mediana 150 g o grande 300 g. Precio por porción." |
| `bebida` | "Bebidas endulzadas con stevia. Precio por 100 ml." |
| otras | "Platos de {nombre en minúsculas} que se ofrecen hoy. Precio por 100 {unidad}." |

El `nombre` de cada sección es el de su categoría (también en las base).

### 4.5 Errores (mensajes copiados de los handlers del admin)

| Clase | `codigo` | HTTP | Mensaje | `campos` |
|---|---|---|---|---|
| `ErrorPlatoNoEncontrado` | `NO_ENCONTRADO` | 404 | "El plato no existe." | — |
| `ErrorCategoriaInexistenteEnPlato` | `REGLA_NEGOCIO` | 422 | "La categoría no existe." | `categoria` |
| `ErrorNombrePlatoRepetido` | `CONFLICTO` | 409 | "Ya existe un plato con ese nombre en la categoría." | `nombre` |
| `ErrorPlatoEnMenu` | `CONFLICTO` | 409 | "El plato está en el menú del día. Quítalo del menú antes de eliminarlo." | — |
| `ErrorCategoriaPlatoEnMenu` | `CONFLICTO` | 409 | "El plato está en el menú del día. Quítalo del menú antes de cambiar su categoría." | `categoria` |
| `ErrorCategoriaNoEncontrada` | `NO_ENCONTRADO` | 404 | "La categoría no existe." | — |
| `ErrorNombreCategoriaInvalido` | `VALIDACION` | 422 | "Escribe un nombre válido." | `nombre` |
| `ErrorCategoriaRepetida` | `CONFLICTO` | 409 | "Ya existe una categoría con ese nombre." | `nombre` |
| `ErrorMaximoCategorias` | `REGLA_NEGOCIO` | 422 | "Llegaste al máximo de categorías." | — |
| `ErrorUnidadFija` | `REGLA_NEGOCIO` | 422 | "La unidad no se puede cambiar en categorías base o con platos." | `unidad` |
| `ErrorCategoriaBase` | `REGLA_NEGOCIO` | 422 | "Las categorías base no se pueden eliminar." | — |
| `ErrorCategoriaConPlatos` | `CONFLICTO` | 409 | "La categoría tiene platos. Elimínalos o muévelos antes de borrarla." | — |
| `ErrorSeccionNoEncontrada` | `NO_ENCONTRADO` | 404 | "La sección del menú no existe." | — |
| `ErrorPlatoNoEnCatalogo` | `NO_ENCONTRADO` | 404 | "El plato no existe en el catálogo." | — |
| `ErrorPlatoDeOtraSeccion` | `REGLA_NEGOCIO` | 422 | "El plato no es de la categoría de esta sección." | — |
| `ErrorPlatoYaEnSeccion` | `CONFLICTO` | 409 | "El plato ya está en esta sección." | — |
| `ErrorPlatoNoEnSeccion` | `NO_ENCONTRADO` | 404 | "El plato no está en esta sección del menú." | — |
| `ErrorSeccionLlena` | `REGLA_NEGOCIO` | 422 | "La sección ya tiene 30 platos." | — |
| `ErrorDiaPasado` | `REGLA_NEGOCIO` | 422 | "No se puede cambiar el menú de un día pasado." | `dia` |

Los errores de archivo (`ARCHIVO_INVALIDO`) los lanza `RecepcionImagenes.recibir` (puerto público de `archivos`, SPEC 02 §5.1).

### 4.6 Eventos

| Clase | `tipo` | `datos` | Lo consume |
|---|---|---|---|
| `MenuCambiado` | `menu.cambiado` | `{ dia: string \| null }` (`null` = cualquier día) | `catalogo` (invalida `menu:` en cada instancia) |
| `ArchivoDescartado` | `archivo.descartado` | `{ archivoId: string }` | `archivos` (borra el archivo, sus variantes y su fila) |

Cuándo se emite `menu.cambiado`:
- `dia` concreto: agregar, quitar o cambiar la disponibilidad en el menú de ese día.
- `null`: crear, editar o eliminar un plato; cambiar o quitar su foto; crear, editar o eliminar una categoría (cambian nombres, precios, fotos o secciones de menús ya cacheados).

## 5 · Casos de uso (`application/use-cases`)

Todos: actor `administrador`, transacción con `UnidadDeTrabajo`, auditoría (`accion` en la columna) y eventos al outbox en la misma `tx`. Tras confirmar, invalidan la caché local (`menu:<dia>` o el prefijo `menu:`).

### 5.1 Platos

| Caso de uso | Entrada | Pasos | Eventos | Errores |
|---|---|---|---|---|
| `ListarPlatosUseCase` | `{ pagina, tamano, categoria?, q? }` | `q` → `normalizarClave` y se quitan `%`, `_` y `\`; `where eliminado_en IS NULL`, `categoria_id` si viene, y `nombre_clave contains q` OR `codigo ILIKE %q%`; orden `codigo`; `count` + `findMany` con `skip`/`take` en `Promise.all` | — | 422 |
| `ObtenerPlatoUseCase` | `id` | Plato vivo | — | 404 |
| `SiguienteCodigoPlatoUseCase` | — | `SELECT last_value, is_called FROM plato_codigo_seq`; `n = is_called ? last_value + 1 : last_value`; no consume la secuencia | — | — |
| `CrearPlatoUseCase` | `GuardarPlatoDto` | Categoría existe (si no, 422 `campos.categoria`); nombre libre en la categoría (`nombre_clave`, platos vivos); `SELECT nextval('plato_codigo_seq')`; `Plato.crear` con `id` UUID v7; inserta; un `P2002` de `platos_categoria_nombre_vivo_uq` por carrera → 409 nombre; auditoría `plato.crear` | `menu.cambiado` (`null`) | 422, 409 |
| `EditarPlatoUseCase` | `id`, `GuardarPlatoDto` | Plato vivo (404); categoría existe (422); si cambia de categoría y está en el menú de hoy o de un día futuro → 409 `ErrorCategoriaPlatoEnMenu`; nombre libre ignorando el mismo plato (409); `editar`; `codigo` no cambia; auditoría `plato.editar` | `menu.cambiado` (`null`) | 404, 422, 409 |
| `EliminarPlatoUseCase` | `id` | Plato vivo (404); `menus_dia_platos` con `plato_id` y `dia >= hoyLima` → 409 `ErrorPlatoEnMenu`; `eliminado_en = ahora`; la foto se conserva (los menús pasados del admin la siguen mostrando); auditoría `plato.eliminar` | `menu.cambiado` (`null`) | 404, 409 |
| `CambiarFotoPlatoUseCase` | `id`, archivo multipart | 1. `RecepcionImagenes.recibir` (SPEC 02 §5.1) con propósito `foto_plato` → `{ archivoId, clave }` (422 `ARCHIVO_INVALIDO` si no es PNG/JPEG/WebP o pasa de 5 MB). 2. En `tx`: plato vivo (404); `plato.cambiarFoto(archivoId, clave)`; guarda `foto_archivo_id` y `foto_clave`; auditoría `plato.foto.cambiar` | `archivo.descartado` (anterior, si había), `menu.cambiado` (`null`) | 422, 404 |
| `QuitarFotoPlatoUseCase` | `id` | Plato vivo (404); si no tiene foto, responde igual (idempotente); `quitarFoto`; `foto_archivo_id = foto_clave = null`; auditoría `plato.foto.quitar` | `archivo.descartado`, `menu.cambiado` (`null`) | 404 |

Si el paso 2 de `CambiarFotoPlatoUseCase` falla (por ejemplo, plato inexistente), el archivo recién recibido queda `pendiente` sin dueño y lo borra el trabajo `limpieza.diaria` a las 24 h (SPEC 02 §6.8).

### 5.2 Categorías

| Caso de uso | Entrada | Pasos | Eventos | Errores |
|---|---|---|---|---|
| `ListarCategoriasUseCase` | — | `findMany` por `orden` | — | — |
| `CrearCategoriaUseCase` | `{ nombre, unidad }` | `id = slugDe(nombre)` (vacío → 422 `ErrorNombreCategoriaInvalido`); `id` o `nombre_clave` existentes → 409; 30 categorías → 422 `ErrorMaximoCategorias`; `base = false`; `orden` = máximo + 1; auditoría `categoria.crear` | `menu.cambiado` (`null`) | 422, 409 |
| `EditarCategoriaUseCase` | `id`, `{ nombre, unidad }` | Existe (404); nombre repetido con otra → 409; `cambiarUnidad` si cambia (422); el `id` no cambia; auditoría `categoria.editar` | `menu.cambiado` (`null`) | 404, 409, 422 |
| `EliminarCategoriaUseCase` | `id` | Existe (404); `puedeEliminarse` (422 base, 409 con platos vivos); en `tx`: 1. borra `menus_dia_platos` de la categoría (todos los días, como el mock); 2. borra físicamente los platos **eliminados** de la categoría (su llave foránea `Restrict` impediría borrar la categoría) y emite `archivo.descartado` por cada foto; 3. borra la categoría; auditoría `categoria.eliminar` | `menu.cambiado` (`null`), `archivo.descartado` × n | 404, 422, 409 |

### 5.3 Menú del día

`dia` ausente = `Reloj.hoyLima()`. En los cambios, `dia < hoyLima` → 422 `ErrorDiaPasado` (la lectura de días pasados sí se permite).

Cada cambio toma un candado de transacción por sección y día: `SELECT pg_advisory_xact_lock(hashtext(${'menu:' + dia + ':' + seccion}))` con `$queryRaw`. Así el máximo de 30 y el `orden` no se rompen con dos clics a la vez.

| Caso de uso | Entrada | Pasos | Eventos | Errores |
|---|---|---|---|---|
| `ObtenerMenuDelDiaAdminUseCase` | `{ dia? }` | Categorías por `orden` + entradas del día con su plato (un solo `findMany` con `include`); una sección por categoría aunque esté vacía; plato con `fotoUrl` (§7.4) | — | 422 |
| `AgregarPlatoAlMenuUseCase` | `seccion`, `{ platoId, dia? }` | Sección = categoría existente (404); plato vivo (404 "El plato no existe en el catálogo."); misma categoría (422); día no pasado (422); ya en el menú del día (PK) → 409; 30 en la sección → 422; inserta con `activo = true`, `orden` = máximo + 1, `agregado_por_id`; auditoría `menu.agregar` | `menu.cambiado` (`dia`) | 404, 422, 409 |
| `QuitarPlatoDelMenuUseCase` | `seccion`, `platoId`, `dia?` | Sección (404); día no pasado (422); entrada existe con esa `categoria_id` (404); borra; auditoría `menu.quitar` | `menu.cambiado` (`dia`) | 404, 422 |
| `CambiarDisponibilidadUseCase` | `seccion`, `platoId`, `{ activo, dia? }` | Igual que quitar; actualiza `activo`; auditoría `menu.disponibilidad` | `menu.cambiado` (`dia`) | 404, 422 |

Los tres cambios devuelven el `MenuDelDiaAdminDto` completo del día.

## 6 · Endpoints

### 6.1 Tabla

Todos solo `administrador` (cocinero y repartidor: 403 `SIN_PERMISO`). Las mutaciones exigen CSRF.

| Método | Ruta (`/api/v1` +) | Entrada | Salida |
|---|---|---|---|
| `GET` | `/admin/platos` | `?pagina=&tamano=&categoria=&q=` | `200 Pagina<PlatoCatalogoDto>` |
| `GET` | `/admin/platos/siguiente-codigo` | — | `200 { codigo }` |
| `GET` | `/admin/platos/{id}` | — | `200 PlatoCatalogoDto` |
| `POST` | `/admin/platos` | `GuardarPlatoDto` | `201 PlatoCatalogoDto` |
| `PUT` | `/admin/platos/{id}` | `GuardarPlatoDto` | `200 PlatoCatalogoDto` |
| `DELETE` | `/admin/platos/{id}` | — | `204` |
| `PUT` | `/admin/platos/{id}/foto` | `multipart/form-data`, campo `foto` | `200 PlatoCatalogoDto` |
| `DELETE` | `/admin/platos/{id}/foto` | — | `200 PlatoCatalogoDto` |
| `GET` | `/admin/categorias-plato` | — | `200 CategoriaPlatoDto[]` |
| `POST` | `/admin/categorias-plato` | `{ nombre, unidad }` | `201 CategoriaPlatoDto` |
| `PUT` | `/admin/categorias-plato/{id}` | `{ nombre, unidad }` | `200 CategoriaPlatoDto` |
| `DELETE` | `/admin/categorias-plato/{id}` | — | `204` |
| `GET` | `/admin/menu-del-dia` | `?dia=` (opcional) | `200 MenuDelDiaAdminDto` |
| `POST` | `/admin/menu-del-dia/{seccion}/platos` | `{ platoId, dia? }` | `200 MenuDelDiaAdminDto` |
| `DELETE` | `/admin/menu-del-dia/{seccion}/platos/{platoId}` | `?dia=` (opcional) | `200 MenuDelDiaAdminDto` |
| `PATCH` | `/admin/menu-del-dia/{seccion}/platos/{platoId}` | `{ activo, dia? }` | `200 MenuDelDiaAdminDto` |

La ruta `siguiente-codigo` se registra antes que `{id}` en el controlador.

### 6.2 DTO

`Id` = `^[a-z0-9-]{1,64}$`. `Dia` = `YYYY-MM-DD` que existe.

```ts
type UnidadPlatoDto = "g" | "ml";

type CategoriaPlatoDto = {
  id: Id;
  nombre: string;
  unidad: UnidadPlatoDto;
  base: boolean;
};

type CrearCategoriaPlatoDto = { nombre: string; unidad: UnidadPlatoDto };
type EditarCategoriaPlatoDto = CrearCategoriaPlatoDto;

type GuardarPlatoDto = {
  nombre: string;
  servicio: "almuerzo";
  categoria: Id;
  precioCentimos: number;
  porcionFija?: number | null;
  proteinaG: number;
  carbohidratosG: number;
  grasaG: number;
};

type TotalesPlatoDto = {
  kcal: number;
  proteinaG: number;
  carbohidratosG: number;
  grasaG: number;
  proteinaKcal: number;
  carbohidratosKcal: number;
  grasaKcal: number;
};

type PlatoCatalogoDto = {
  id: Id;
  codigo: string;
  nombre: string;
  categoria: Id;
  servicio: "almuerzo";
  cantidadBase: 100;
  unidad: UnidadPlatoDto;
  precioCentimos: number;
  porcionFija: number | null;
  totales: TotalesPlatoDto;
  fotoUrl: string | null;
  fotoEstado: "sin_foto" | "procesando" | "lista";
};

type SiguienteCodigoPlatoDto = { codigo: string };

type ConsultaPlatosDto = { pagina?: number; tamano?: number; categoria?: Id; q?: string };

type PaginaDto<T> = { items: T[]; total: number; pagina: number; tamano: number };

type PlatoDelMenuDto = {
  platoId: Id;
  nombre: string;
  kcal: number;
  precioCentimos: number;
  porcionFija: number | null;
  activo: boolean;
  fotoUrl: string | null;
};

type SeccionMenuDto = {
  id: Id;
  nombre: string;
  nota: string;
  categoria: Id;
  unidad: UnidadPlatoDto;
  platos: PlatoDelMenuDto[];
};

type MenuDelDiaAdminDto = { dia: Dia; secciones: SeccionMenuDto[] };

type AgregarPlatoMenuDto = { platoId: Id; dia?: Dia };
type CambiarDisponibilidadDto = { activo: boolean; dia?: Dia };
```

Límites:

| Campo | Regla |
|---|---|
| `categoria.nombre` | 2–40, texto seguro |
| `plato.nombre` | 2–80, texto seguro |
| `servicio` | literal `"almuerzo"` |
| `precioCentimos` | entero 1–100 000 |
| `porcionFija` | `null` (por defecto) o entero 1–5000 |
| `proteinaG`, `carbohidratosG`, `grasaG` | 0–100, un decimal como máximo; suma ≤ 100 (`campos.grasaG`: "La suma de macros no puede pasar de 100 g.") |
| `pagina` | entero ≥ 1, por defecto 1 |
| `tamano` | entero 1–50, por defecto 10 |
| `q` | ≤ 80 |
| `foto` | Un solo archivo, ≤ `ARCHIVOS_MAX_MB` (5 MB), PNG, JPEG o WebP por firma. Otro campo o más de un archivo → 422 `VALIDACION` |
| secciones por menú | 1–30 |
| platos por sección | 0–30 |

Reglas de salida:
- `PlatoCatalogoDto.totales`: macros tal cual (con su decimal) y kcal de §4.2.
- `fotoUrl`: `AlmacenArchivos.urlPublica(<clave sin .webp>@480.webp)` solo si el archivo de la foto está `listo`; si no, `null`.
- `fotoEstado`: `sin_foto` si no hay `foto_archivo_id`; `procesando` si el archivo está `pendiente`; `lista` si está `listo`.
- `PlatoDelMenuDto`: `nombre`, `kcal`, `precioCentimos`, `porcionFija` y `fotoUrl` salen del catálogo en el momento de leer, así que una edición del plato se ve en el menú.
- `GET /admin/menu-del-dia` de un día pasado muestra también los platos eliminados después (historial).

Ejemplo (`POST /admin/platos` con "Seco de pollo"):

```json
{
  "id": "019379b2-6c1d-7f00-9a3e-2b1c0d4e5f60",
  "codigo": "PLA014",
  "nombre": "Seco de pollo",
  "categoria": "plato",
  "servicio": "almuerzo",
  "cantidadBase": 100,
  "unidad": "g",
  "precioCentimos": 690,
  "porcionFija": null,
  "totales": { "kcal": 138, "proteinaG": 15.4, "carbohidratosG": 8, "grasaG": 4.9, "proteinaKcal": 62, "carbohidratosKcal": 32, "grasaKcal": 44 },
  "fotoUrl": null,
  "fotoEstado": "sin_foto"
}
```

### 6.3 Errores por endpoint

| Endpoint | 401 / 403 | 422 | 404 | 409 |
|---|---|---|---|---|
| `GET /admin/platos` | sí | `pagina`, `tamano`, `categoria`, `q` | — | — |
| `GET /admin/platos/{id}` | sí | `id` con formato inválido | inexistente o eliminado | — |
| `POST /admin/platos` | sí | forma, macros, `categoria` inexistente (`REGLA_NEGOCIO`) | — | nombre repetido |
| `PUT /admin/platos/{id}` | sí | igual que `POST` | inexistente | nombre repetido, cambio de categoría estando en menú |
| `DELETE /admin/platos/{id}` | sí | `id` | inexistente | en el menú de hoy o futuro |
| `PUT /admin/platos/{id}/foto` | sí | `ARCHIVO_INVALIDO`, campo o cantidad de archivos | inexistente | — |
| `DELETE /admin/platos/{id}/foto` | sí | `id` | inexistente | — |
| `POST /admin/categorias-plato` | sí | forma, nombre sin letras ni números, máximo 30 | — | nombre repetido |
| `PUT /admin/categorias-plato/{id}` | sí | forma, unidad fija | inexistente | nombre repetido |
| `DELETE /admin/categorias-plato/{id}` | sí | base | inexistente | con platos |
| `GET /admin/menu-del-dia` | sí | `dia` | — | — |
| `POST .../{seccion}/platos` | sí | forma, otra categoría, sección llena, día pasado | sección, plato | ya en la sección |
| `DELETE .../{seccion}/platos/{platoId}` | sí | `dia`, día pasado | sección, plato fuera del menú | — |
| `PATCH .../{seccion}/platos/{platoId}` | sí | forma, día pasado | sección, plato fuera del menú | — |

## 7 · Infraestructura

### 7.1 Estructura

```
src/modules/catalogo/
  domain/
    entities/
    value-objects/
    services/
    errors/
    events/
    repositories/
  application/
    use-cases/
    ports/
    dto/
    public/consulta-catalogo.ts
    event-handlers/invalidar-cache-menu.handler.ts
  infrastructure/
    persistence/prisma-platos.repository.ts
    persistence/prisma-categorias.repository.ts
    persistence/prisma-menu-del-dia.repository.ts
    persistence/catalogo.mapper.ts
    adapters/consulta-catalogo.adapter.ts
    http/platos-admin.controller.ts
    http/categorias-plato-admin.controller.ts
    http/menu-del-dia-admin.controller.ts
    http/dto/
    http/presenters/
    catalogo.module.ts
```

### 7.2 Repositorios (`select` exacto)

Plato para DTO:

```ts
const SELECT_PLATO = {
  id: true, codigo: true, nombre: true, categoriaId: true, servicio: true, unidad: true,
  precioCentimos: true, porcionFija: true, proteinaG: true, carbohidratosG: true, grasaG: true,
  kcal: true, fotoArchivoId: true, fotoClave: true,
} as const;
```

Lista paginada:

```ts
const where = {
  eliminadoEn: null,
  ...(categoria ? { categoriaId: categoria } : {}),
  ...(q ? { OR: [{ nombreClave: { contains: q } }, { codigo: { contains: q, mode: "insensitive" } }] } : {}),
};
const [total, filas] = await Promise.all([
  prisma.plato.count({ where }),
  prisma.plato.findMany({ where, select: SELECT_PLATO, orderBy: { codigo: "asc" }, skip, take }),
]);
```

Menú del día del admin (una consulta para las entradas, otra para las categorías, en paralelo):

```ts
prisma.categoriaPlato.findMany({ select: { id: true, nombre: true, unidad: true, base: true, orden: true }, orderBy: { orden: "asc" } });
prisma.platoDelMenu.findMany({
  where: { dia },
  select: {
    platoId: true, categoriaId: true, activo: true, orden: true,
    plato: { select: { nombre: true, kcal: true, precioCentimos: true, porcionFija: true, fotoArchivoId: true, fotoClave: true } },
  },
  orderBy: [{ categoriaId: "asc" }, { orden: "asc" }],
});
```

Con `relationJoins`, el `include` del plato es un solo `JOIN` (sin N+1).

Otras consultas:
- `estaEnMenuDesde(platoId, hoy)`: `prisma.platoDelMenu.findFirst({ where: { platoId, dia: { gte: hoy } }, select: { dia: true } })` (índice `(plato_id, dia)`).
- `contarEnSeccion(dia, categoriaId)`: `count` sobre el índice `(dia, categoria_id, orden)`.
- `siguienteOrden(dia, categoriaId)`: `aggregate({ _max: { orden: true } })`.
- `tienePlatosVivos(categoriaId)`: `findFirst({ where: { categoriaId, eliminadoEn: null }, select: { id: true } })`.
- `siguienteCodigo()`: `$queryRaw<{ last_value: bigint; is_called: boolean }[]>\`SELECT last_value, is_called FROM plato_codigo_seq\``.
- `nextvalCodigo(tx)`: `$queryRaw\`SELECT nextval('plato_codigo_seq') AS n\``.

### 7.3 Estado de la foto (puerto público de `archivos`)

El módulo `archivos` expone `ConsultaArchivos` en `src/modules/archivos/application/public/consulta-archivos.ts` (SPEC 02 §5.1 y §6.8). Aquí se usa solo:

```ts
estados(ids: string[]): Promise<Map<string, "pendiente" | "listo">>;
```

Implementación (SPEC 02): `prisma.archivo.findMany({ where: { id: { in: ids } }, select: { id: true, estado: true } })`.

Los presentadores juntan los `fotoArchivoId` de la página o del menú y hacen **una** llamada a `estados` (sin N+1).

### 7.4 URL de la foto

`urlFoto(clave)`:
- Variante de lista: `urlPublica(clave.replace(/\.webp$/, "@480.webp"))`.
- Variante grande (para la SPEC 12): `urlPublica(clave)` (1600 px).

Con el disco local, `foto_plato` se sirve público con `Cache-Control: public, max-age=31536000, immutable`; la clave cambia con cada foto nueva, así que la caché del navegador nunca queda vieja (SPEC 02 §6.8).

### 7.5 Subida multipart

- El controlador usa `@fastify/multipart` (`request.file({ limits: { fileSize: ARCHIVOS_MAX_MB * 1_048_576, files: 1 } })`).
- Solo acepta el campo `foto`. Si el archivo se corta por tamaño (`file.truncated`) → 422 `ARCHIVO_INVALIDO` "Sube una imagen PNG, JPG o WebP de hasta 5 MB.".
- Pasa el `Buffer` a `RecepcionImagenes.recibir`. El tipo se decide por firma, nunca por el nombre ni por `Content-Type`.

### 7.6 Caché e invalidación

- Las rutas del admin no usan caché.
- `ConsultaCatalogo` usa `menu:<dia>` con TTL 60 s (SPEC 02 §6.3).
- `InvalidarCacheMenuHandler` se suscribe a `menu.cambiado` en cada instancia: `dia` → `invalidar("menu:<dia>")`; `null` → `invalidar("menu:")`.

### 7.7 Puerto público (`application/public/consulta-catalogo.ts`)

Símbolo `CONSULTA_CATALOGO` (SPEC 02 §5.1). En v1 ningún otro módulo lo usa: la SPEC 13 revalida el pedido con `ServicioPorcion` (SPEC 12). Queda publicado para lecturas del menú vigente desde otros módulos. Su caché usa la clave `menu:<dia>`; el menú del cliente de la SPEC 12 usa `menu:<dia>:cliente`, así las dos formas no chocan y las dos se invalidan con el prefijo `menu:`.

```ts
export type CategoriaBase = "plato" | "carbohidrato" | "ensalada" | "bebida";

export interface ItemDelMenuVigente {
  platoId: string;
  codigo: string;
  nombre: string;
  categoria: CategoriaBase;
  unidad: "g" | "ml";
  precioCentimos: number;
  porcionFija: number | null;
  por100: { kcal: number; proteinaG: number; carbohidratosG: number; grasaG: number };
  fotoUrl: string | null;
  fotoUrlGrande: string | null;
  orden: number;
}

export interface MenuVigente {
  dia: string;
  items: ItemDelMenuVigente[];
}

export interface ConsultaCatalogo {
  menuDelDia(dia: string): Promise<MenuVigente>;
  itemDelMenu(dia: string, platoId: string): Promise<ItemDelMenuVigente | null>;
}
```

Reglas:
- Solo entradas con `activo = true`, de las 4 categorías base, con plato vivo, ordenadas por `orden` de categoría y luego por `orden` de entrada.
- `por100` toma `kcal` de la columna y los macros como `number` (un decimal).
- `fotoUrl` (variante 480) y `fotoUrlGrande` solo si el archivo está `listo`.
- `itemDelMenu` lee del mismo `MenuVigente` cacheado; `null` si no está o está agotado.
- Las categorías que no son base no llegan a la web del cliente (cerebro: solo las 4 base).

### 7.8 Módulo Nest

- `CatalogoModule` importa `ArchivosModule` (por `RECEPCION_IMAGENES` y `CONSULTA_ARCHIVOS`) y exporta `CONSULTA_CATALOGO`.
- Casos de uso con `useFactory`.
- Controladores con `@Roles("administrador")`.

## 8 · Rendimiento

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 05 | Paginación | `/admin/platos` con `tamano` ≤ 50 | e2e: `tamano=51` → 422; `tamano=5` → 5 ítems y `total = 13` con la semilla |
| 07 | Colas | La foto se re-codifica en `imagenes.procesar`; el borrado de la anterior va por `archivo.descartado`. El `PUT` de la foto no espera a sharp | e2e: el `PUT` responde con `fotoEstado = "procesando"` en < 300 ms con una imagen de 4 MB |
| 08 | Sin N+1 | Menú con `JOIN` y estados de fotos en una sola consulta `IN` | Integración: contar consultas en `GET /admin/menu-del-dia` = 3 (categorías, entradas, archivos), sin importar cuántos platos haya |
| 09 | Compresión | Listas y menú > 1 KB con Brotli | e2e |
| 10 | Caché | `menu:<dia>` 60 s en el puerto público | Unitaria: 20 llamadas = 1 lectura; tras `menu.cambiado` se recarga |
| 16 | Paralelo | `count` + `findMany`; categorías + entradas | Traza |
| 17 | Índices | Los 4 de §3, con su `EXPLAIN ANALYZE` en la SPEC 18 | `EXPLAIN` de la lista por categoría usa `platos (categoria_id, codigo)`; el de "¿está en menú?" usa `(plato_id, dia)` |
| 24 | Columnas | `SELECT_PLATO` y los `select` de §7.2 | Log de Prisma |

## 9 · Seguridad

- Solo `administrador`. Las mutaciones exigen CSRF.
- Validación completa (§6.2) con `forbidNonWhitelisted`. Textos sin `<`, `>` ni caracteres de control.
- `q` se normaliza y se le quitan `%`, `_` y `\` antes de llegar a `contains`.
- Foto: tipo por firma, tamaño máximo, nombre generado por el servidor, re-codificada con sharp (quita EXIF y GPS), servida con `nosniff`.
- Borrado lógico de platos: los pedidos guardan copias y la auditoría conserva el rastro.
- Auditoría (`accion`): `plato.crear`, `plato.editar`, `plato.eliminar`, `plato.foto.cambiar`, `plato.foto.quitar`, `categoria.crear`, `categoria.editar`, `categoria.eliminar`, `menu.agregar`, `menu.quitar` y `menu.disponibilidad`, con `recursoId` = id del plato, de la categoría o `<dia>:<platoId>`.

## 10 · Uso en las webs

La conexión real es de la SPEC 20 (admin). La web del cliente consume este módulo a través de la SPEC 12.

### 10.1 `ambrosia-admin`

| Archivo | `// TODO:` que se resuelve | Endpoint |
|---|---|---|
| `src/modulos/platos/infraestructura/fabrica-repositorio-platos.ts:6` | "devolver crearRepositorioPlatosHttp() (GET, POST y PUT /admin/platos, specs-backend/admin/BACKEND.md §5) cuando USAR_MOCKS sea false (SPEC 20)." | `/admin/platos*` |
| `src/modulos/platos/infraestructura/fabrica-repositorio-categorias-plato.ts:6` | "devolver crearRepositorioCategoriasPlatoHttp() (GET y POST /admin/categorias-plato, …) cuando USAR_MOCKS sea false (SPEC 20)." | `/admin/categorias-plato*` |
| `src/modulos/platos/infraestructura/mocks/repositorio-categorias-plato-mock.ts:14` | "GET /admin/categorias-plato" | `GET /admin/categorias-plato` |
| `…/repositorio-categorias-plato-mock.ts:19` | "POST /admin/categorias-plato" | `POST /admin/categorias-plato` |
| `…/repositorio-categorias-plato-mock.ts:24` | "PUT /admin/categorias-plato/{id}" | `PUT /admin/categorias-plato/{id}` |
| `…/repositorio-categorias-plato-mock.ts:31` | "DELETE /admin/categorias-plato/{id}" | `DELETE /admin/categorias-plato/{id}` |
| `src/modulos/platos/infraestructura/mocks/repositorio-platos-mock.ts:14` | "GET /admin/platos?pagina=&tamano=&categoria=&q=" | `GET /admin/platos` |
| `…/repositorio-platos-mock.ts:19` | "GET /admin/platos/{id}" | `GET /admin/platos/{id}` |
| `…/repositorio-platos-mock.ts:24` | "GET /admin/platos/siguiente-codigo" | `GET /admin/platos/siguiente-codigo` |
| `…/repositorio-platos-mock.ts:29` | "POST /admin/platos" | `POST /admin/platos` |
| `…/repositorio-platos-mock.ts:34` | "PUT /admin/platos/{id}" | `PUT /admin/platos/{id}` |
| `…/repositorio-platos-mock.ts:39` | "DELETE /admin/platos/{id}" | `DELETE /admin/platos/{id}` |
| `src/modulos/menu-del-dia/infraestructura/fabrica-repositorio-menu-del-dia.ts:6` | "devolver crearRepositorioMenuDelDiaHttp() (/admin/menu-del-dia, …) cuando USAR_MOCKS sea false (SPEC 20)." | `/admin/menu-del-dia*` |
| `src/modulos/menu-del-dia/infraestructura/mocks/repositorio-menu-del-dia-mock.ts:14` | "GET /admin/menu-del-dia?dia=" | `GET /admin/menu-del-dia` |
| `…/repositorio-menu-del-dia-mock.ts:19` | "POST /admin/menu-del-dia/{seccion}/platos { platoId }" | `POST` |
| `…/repositorio-menu-del-dia-mock.ts:26` | "DELETE /admin/menu-del-dia/{seccion}/platos/{platoId}" | `DELETE` |
| `…/repositorio-menu-del-dia-mock.ts:33` | "PATCH /admin/menu-del-dia/{seccion}/platos/{platoId} { activo }" | `PATCH` |
| `src/mock-server/seeds/platos.ts:30` | "reemplazar por GET /admin/platos del backend …; el catálogo real lo mantiene la nutricionista." | Semilla demo del backend (SPEC 03 §7.2); se borra con el mock |
| `src/mock-server/seeds/categorias-plato.ts:3` | "reemplazar por GET /admin/categorias-plato del backend …" | Semilla de catálogos fijos (SPEC 03 §7.1) |
| `src/mock-server/seeds/menu-del-dia.ts:6` | "reemplazar por GET /admin/menu-del-dia del backend …; el menú real lo arma la nutricionista cada día." | Semilla demo (SPEC 03 §7.2) |

Cambios de contrato en el admin (SPEC 20):
- `platos.contrato.ts`:
  - `PlatoCatalogoDto` + `fotoUrl: string | null` y `fotoEstado`.
  - `esquemaGramosMacro` con la comprobación tolerante de §4.1, `Math.abs(v * 10 - Math.round(v * 10)) < 1e-9` (hoy `1.1` falla por coma flotante).
- `menu-del-dia.contrato.ts`: `PlatoDelMenuDto` + `fotoUrl`.
- `endpoints.ts`: `platos.cambiarFoto` (`PUT /admin/platos/{id}/foto`) y `platos.quitarFoto` (`DELETE /admin/platos/{id}/foto`).
- Formulario de plato con subida de foto (vista previa, `accept="image/png,image/jpeg,image/webp"`, 5 MB) y miniatura en la lista.
- Mensajes nuevos que la web debe mostrar: 409 al cambiar la categoría de un plato que está en el menú, 422 "La sección ya tiene 30 platos." y 422 "No se puede cambiar el menú de un día pasado.".

### 10.2 `ambrosia-frontend`

Ningún `// TODO:` se resuelve aquí. `ItemMenuDto.fotoUrl` (ya existe en `src/api/menu.contrato.ts`) se llenará en la SPEC 12 con `ItemDelMenuVigente.fotoUrl`.

## 11 · Pruebas

### 11.1 Unitarias

- `calcularTotalesPlato`: las 4 filas de §4.2.
- `GramosMacro`: `1.1`, `15.4` y `0` válidos; `1.15` y `-1` inválidos; `100.1` inválido.
- `ComposicionPor100`: `50 / 30 / 21` → error (suma 101).
- `CodigoPlato.desdeNumero`: `1` → `PLA001`; `14` → `PLA014`; `1000` → `PLA1000`.
- `slugDe`: "Postres Fríos" → `postres-frios`; "¡¡ !!" → vacío.
- `CategoriaPlato`: base no se elimina; con platos vivos no cambia de unidad.
- `MenuDelDia.agregar`: otra categoría → `ErrorPlatoDeOtraSeccion`; repetido → `ErrorPlatoYaEnSeccion`; el 31.º → `ErrorSeccionLlena`.
- `info-seccion-menu`: nota de `bebida` y de una categoría nueva "Postres" en `g` → "Platos de postres que se ofrecen hoy. Precio por 100 g.".
- Casos de uso con fakes: cada error de §4.5; cada caso emite los eventos de §4.6 y una auditoría.

### 11.2 Integración (Testcontainers)

- `CrearPlatoUseCase` 20 veces en paralelo → 20 códigos distintos y consecutivos.
- `siguiente-codigo` no consume: dos lecturas seguidas devuelven el mismo código.
- Nombre único por categoría: "Seco de Pollo" choca con "Seco de pollo"; se puede reutilizar tras eliminar el plato original.
- `EliminarCategoriaUseCase` sobre una categoría con un plato eliminado que estuvo en menús pasados: borra entradas, plato y categoría, y deja un `archivo.descartado` si tenía foto.
- El candado por sección: 31 `POST` concurrentes sobre una sección vacía → 30 entradas y 1 error 422.
- `GET /admin/menu-del-dia` hace 3 consultas con 12 o con 60 platos.

### 11.3 E2E (semilla demo, reloj fijo en un día con menú)

- `GET /admin/platos?tamano=50` → `total = 13`, el primero `PLA001` "Seco de pollo" con `totales.kcal = 138`.
- `GET /admin/platos?q=seco` → 1; `?q=pla01` → `PLA010`…`PLA013`; `?categoria=bebida` → 3.
- `GET /admin/platos/siguiente-codigo` → `{ "codigo": "PLA014" }`.
- `POST /admin/platos` con `categoria: "postres"` inexistente → 422 `REGLA_NEGOCIO` con `campos.categoria`.
- `POST /admin/platos` "seco de pollo" en `plato` → 409 con `campos.nombre`.
- `DELETE /admin/platos/{seco}` → 409 "El plato está en el menú del día…"; tras quitarlo del menú → 204, y luego `GET /admin/platos/{seco}` → 404.
- `PUT /admin/platos/{id}/foto` con un PNG de 200 KB → 200 con `fotoEstado = "procesando"`; tras correr la cola → `GET` con `fotoEstado = "lista"` y `fotoUrl` terminado en `@480.webp`.
- `PUT /admin/platos/{id}/foto` con un `.exe` renombrado a `.png` → 422 `ARCHIVO_INVALIDO`; con 6 MB → 422.
- Cambiar la foto dos veces → el primer archivo desaparece del disco después de procesar `archivo.descartado`.
- `DELETE /admin/categorias-plato/plato` → 422 base; crear "Postres" en `g` → 201 con `id = "postres"` y una sección vacía nueva en `GET /admin/menu-del-dia`; repetir → 409.
- `PUT /admin/categorias-plato/bebida` con `unidad: "g"` → 422 `campos.unidad`.
- `GET /admin/menu-del-dia` → 4 secciones; `plato` con 4 platos (Pescado `activo = false`).
- `POST /admin/menu-del-dia/plato/platos` con el id de "Arroz blanco" → 422 "El plato no es de la categoría de esta sección.".
- `PATCH` de Pescado con `activo: true` → 200 y la sección muestra los 4 activos.
- `POST` con `dia` de ayer → 422 `campos.dia`.
- Cocinero en cualquier ruta de esta spec → 403; sin sesión → 401.
- `ConsultaCatalogo.menuDelDia(hoy)` tras desactivar "Limonada" → no la incluye (sin esperar 60 s).

## 12 · Criterios de aceptación

1. Los 16 endpoints de §6.1 responden con los DTO de §6.2 y los errores de §6.3, con los mensajes de §4.5.
2. Las kcal las calcula el servidor con 4/4/9 y coinciden con la tabla de §4.2.
3. El código `PLA` sale de `plato_codigo_seq`, nunca se reutiliza y no cambia al editar.
4. Eliminar un plato es lógico y responde 409 si está en el menú de hoy o de un día futuro.
5. La foto se valida por firma, se re-codifica en cola, `fotoUrl` apunta a la variante `@480.webp` solo cuando está lista, y la foto anterior se borra por `archivo.descartado`.
6. Una sección nunca pasa de 30 platos, ni con peticiones concurrentes; el 31.º responde 422 (no 500).
7. Cada cambio deja auditoría y un `menu.cambiado` en el outbox; `ConsultaCatalogo` ve el cambio en la siguiente lectura en la misma instancia y en < 5 s en otra.
8. `ConsultaCatalogo` está exportada con los tipos de §7.7 y probada.
9. `pnpm verificar`, `pnpm test:integracion` y `pnpm test:e2e` en verde; cobertura ≥ 90 % en `domain` y `application` del módulo.

## 13 · Supuestos y pendientes

- **Cambio de categoría de un plato que está en el menú de hoy o futuro → 409.** El mock no lo revisa, pero la entrada del menú guarda `categoria_id` y quedaría en otra sección.
- **No se edita el menú de días pasados** (422). Las pantallas solo editan hoy y los pedidos ya guardan copias. Leer días pasados sí se puede.
- **Eliminar una categoría** borra sus entradas de menú de todos los días (como el mock) y borra físicamente los platos eliminados de esa categoría. Los pedidos no se ven afectados porque guardan copias.
- **`fotoEstado`** es un campo nuevo del admin para mostrar "Procesando foto…" mientras corre la cola. La web del cliente solo recibe `fotoUrl` cuando la foto está lista.
- La foto de un plato eliminado se conserva hasta que su categoría se elimine (los menús pasados del admin la muestran).
- `PUT /admin/platos/{id}/foto` responde `200` con el plato (no `204`) para que la web actualice la miniatura sin otra petición. `DELETE …/foto` también responde `200` y es idempotente.
- `kcal` se guarda; los demás totales se recalculan al leer.
- Publicar el menú (en vez de cambios inmediatos) sigue pendiente (P8 del admin antiguo). Cada cambio se ve de inmediato en la web del cliente (≤ 60 s si otra instancia aún no recibe el evento).
- El puerto `ConsultaArchivos` (con `estados`) pertenece al módulo `archivos` y está en la SPEC 02 §5.1.
