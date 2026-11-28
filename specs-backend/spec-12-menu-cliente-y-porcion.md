# SPEC 12 · Menú del cliente y porción

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01, 02, 03, 07, 08, 10 · Cerebro: §3.3 (módulo `catalogo`), §4, §6, §8, §14 (catálogo sin ingredientes ni alérgenos; porción del admin)

## 1 · Objetivo

Completar la parte del **cliente** del módulo `catalogo`:

- `GET /menu/del-dia` con el menú de hoy armado desde el catálogo del admin (SPEC 08).
- `GET /menu/platos/{id}` con el detalle del plato y sus opciones.
- `POST /menu/platos/{id}/porcion` con la porción exacta del almuerzo del cliente según su control de hoy.
- Un puerto público de porción para que `pedidos` (SPEC 13) revalide todo al crear el pedido.

Las reglas del mock (`ambrosia-frontend/src/mock-server/calculos/porcion.ts`, `reglas/catalogo-menu.ts`, `handlers/menu.ts`) se portan con dos cambios de negocio ya decididos: **el catálogo no tiene ingredientes ni alérgenos** (no se filtra por alergias) y **la porción fija del admin manda**.

## 2 · Alcance

**Entra**
- Casos de uso, presentadores y controlador de las tres rutas del cliente.
- Dominio puro de la porción en `catalogo/domain/services/porcion/`.
- `ServicioPorcion` en `catalogo/application/public/`.
- Caché `menu:<dia>` e invalidación por `menu.cambiado`.
- Nuevo contrato `MenuDelDiaDto` / `ItemMenuDto` / `PlatoDto` (lista de cambios para la SPEC 19).

**No entra**
- Altas, fotos y menú del día del admin: SPEC 08.
- Horario y configuración: SPEC 07 (aquí solo se lee).
- Crear el pedido: SPEC 13.
- Cambios en `ambrosia-frontend`: se listan en §10 y se hacen en la SPEC 19.
- Categorías no base: solo existen en el admin; la web del cliente usa las 4 base.

## 3 · Modelo de datos

Tablas de la SPEC 03, solo lectura:

| Tabla | Uso |
|---|---|
| `menus_dia_platos` | Platos del menú del día (`dia`, `plato_id`, `categoria_id`, `activo`, `orden`) |
| `platos` | Nombre, unidad, `precio_centimos`, `porcion_fija`, macros por 100, `kcal`, `foto_clave`, `eliminado_en` |
| `categorias_plato` | Solo las 4 base (`base = true`): `plato`, `carbohidrato`, `ensalada`, `bebida` |
| `configuracion` | `hora_inicio_pedidos`, `hora_fin_pedidos`, `ignorar_horario`, `telefono_atencion`, `porcion_bebida_ml` (vía `ConsultaConfiguracion`, SPEC 07) |
| `controles_diarios` | Metas del almuerzo (vía `ConsultaNutricion.metasDelAlmuerzo`, SPEC 10) |

Índice que usa: `menus_dia_platos (dia, categoria_id, orden)` (SPEC 03 §6). **Migración nueva:** ninguna.

Significado de las columnas del plato (igual que en el admin, `cantidadBase = 100`):

- `porcion_fija = null` → `precio_centimos` es el precio **por 100 g o 100 ml**.
- `porcion_fija = n` → la porción es siempre `n` (en la unidad del plato) y `precio_centimos` es el precio **de esa porción**.
- `kcal` = `round(proteína × 4) + round(carbohidratos × 4) + round(grasa × 9)` por 100 (lo calcula la SPEC 08 al guardar).

## 4 · Dominio (`catalogo/domain/`)

### 4.1 Tipos

```ts
export type TipoItemMenu = "menu" | "carbohidrato" | "bebida" | "ensalada";
export type IconoItem = "general" | "carbohidrato" | "ensalada" | "bebida";
export type Unidad = "g" | "ml";

export interface NutricionPor100 {
  kcal: number;
  proteinaG: number;
  carbohidratosG: number;
  grasaG: number;
}

export interface PorcionFija {
  cantidad: number;
  unidad: Unidad;
  precioCentimos: number;
}

export interface ItemMenu {
  id: string;
  tipo: TipoItemMenu;
  nombre: string;
  icono: IconoItem;
  fotoClave: string | null;
  unidad: Unidad;
  porCada100: NutricionPor100;
  precioPor100Centimos: number | null;
  porcionFija: PorcionFija | null;
  orden: number;
}

export interface MetasAlmuerzo {
  kcal: number;
  proteinaG: number;
  carbohidratosG: number;
  grasaG: number;
}

export interface EleccionPorcion {
  plato: ItemMenu;
  carbohidrato: ItemMenu;
  bebida: ItemMenu | null;
  ensalada: ItemMenu | null;
}
```

### 4.2 Mapeo categoría → tipo e icono (`services/mapeo-categoria.ts`)

| Categoría base | `tipo` | `icono` |
|---|---|---|
| `plato` | `menu` | `general` |
| `carbohidrato` | `carbohidrato` | `carbohidrato` |
| `ensalada` | `ensalada` | `ensalada` |
| `bebida` | `bebida` | `bebida` |

Un plato de una categoría no base nunca llega a la web del cliente.

`precioPor100Centimos = porcionFija ? null : precio_centimos`. `porcionFija = porcion_fija ? { cantidad: porcion_fija, unidad, precioCentimos: precio_centimos } : null`.

### 4.3 Constantes (`services/porcion/constantes-porcion.ts`)

| Constante | Valor |
|---|---|
| `LIMITES_GRAMOS.plato` | 80–600 |
| `LIMITES_GRAMOS.carbohidrato` | 0–500 |
| `PASO_GRAMOS` | 5 |
| `PASO_CENTIMOS` | 10 |
| `PORCENTAJE_PLATO_SIN_PROTEINA` | 50 |
| `PORCION_ENSALADA_POR_DEFECTO_G` | 150 (solo si una ensalada no tiene `porcionFija`; ver §13) |
| `KCAL_POR_GRAMO` | proteína 4 · carbohidratos 4 · grasa 9 |
| `REPARTO_ENERGIA_SIN_MACROS` | proteína 25 · carbohidratos 50 · grasa 25 (`metasDesdeKcal`, se porta aunque hoy nadie la usa en el flujo) |

### 4.4 Fórmulas de la porción (`services/porcion/calcular-porcion.ts`, puras)

Redondeo con `Math.round` de JavaScript (la mitad sube). `redondearA(v, paso) = Math.round(v / paso) × paso`. `acotar(v, min, max)`.

`aporte(item, cantidad)` = `porCada100 × cantidad / 100` para kcal y cada macro (sin redondear).

`precioDeCantidad(item, cantidad)`:
- con `porcionFija` → `porcionFija.precioCentimos`;
- sin ella → `redondearA(precioPor100Centimos × cantidad / 100, 10)`.

**Cantidad de cada parte**

| Parte | Cantidad |
|---|---|
| Plato (`menu`) | Con `porcionFija` → esa cantidad. Si no: `crudo = proteinaG > 0 ? metas.proteinaG / proteinaG × 100 : kcal > 0 ? metas.kcal × 50 / 100 / kcal × 100 : 80`; cantidad = `acotar(redondearA(crudo, 5), 80, 600)` |
| Ensalada | `porcionFija.cantidad` del ítem (`PORCION_ENSALADA_POR_DEFECTO_G` si no tiene); 0 si no eligió ensalada |
| Bebida | `porcionFija.cantidad` si la tiene; si no, `configuracion.porcion_bebida_ml` (250); 0 si no eligió bebida |
| Carbohidrato | Con `porcionFija` → esa cantidad. Si no: si `carbohidratosG por 100 ≤ 0` → 0; si no, `faltante = max(0, metas.carbohidratosG − (aporte del plato + ensalada + bebida en carbohidratos))` y cantidad = `acotar(redondearA(faltante / carbohidratosG × 100, 5), 0, 500)` |

**Resultado (`calcularPorcion(metas, eleccion, porcionBebidaMl)`)**

1. Error de dominio si `metas.kcal` no es entero positivo.
2. Partes en este orden: plato (`g`), carbohidrato (`g`), bebida (`ml`) si hay, ensalada (`g`) si hay. La unidad de cada parte es la del plato.
3. Por parte: `{ tipo, itemId, nombre, cantidad, unidad, kcal: Math.round(aporte.kcal), proteinaG, carbohidratosG, grasaG (cada uno Math.round del aporte), precioCentimos }`.
4. Totales: `kcal = max(1, Math.round(Σ kcal sin redondear))`; `proteinaG`, `carbohidratosG` y `grasaG` = `Math.round(Σ sin redondear)`; `precioCentimos = Σ precio de las partes`.

Los macros por parte no salen en `PorcionDto` (el contrato no los tiene), pero los necesita `pedidos_componentes` (SPEC 13); por eso los devuelve el servicio interno.

### 4.5 Reglas del menú (`services/reglas-menu.ts`)

- `itemsDelMenu(filas)`: solo `activo = true`, plato no eliminado, categoría base; orden por categoría (`plato`, `carbohidrato`, `ensalada`, `bebida`) y `orden`.
- `buscarPlato(items, id)`: ítem con ese `id` y `tipo = "menu"`, si no `ErrorPlatoNoEncontrado`.
- `carbohidratoBase(items)`: el **primer** carbohidrato activo del menú por `orden`. Sin carbohidratos → `ErrorOpcionInvalida`.
- `opciones(items)`: `{ carbohidratos, bebidas, ensaladas }` con `{ clave: id, etiqueta: nombre }` de los activos del menú, en orden. **Ya no se filtra por alergias.**
- `resolverEleccion(items, plato, { carbohidrato, bebida, ensalada })`: cada id debe ser un ítem del menú de hoy **del tipo correcto**; si no, `ErrorOpcionInvalida`.

### 4.6 Errores

| Clase | `codigo` | HTTP | Mensaje (textual del mock) |
|---|---|---|---|
| `ErrorPlatoNoEncontrado` | `NO_ENCONTRADO` | 404 | Ese plato no está en el menú de hoy. |
| `ErrorOpcionInvalida` | `REGLA_NEGOCIO` | 422 | Esa opción no está disponible para este plato. |
| `ErrorSinControlDeHoy` | `CONFLICTO` | 409 | Primero haz tu Control Diario Calórico de hoy. |
| `ErrorMenuSoloHoy` | `REGLA_NEGOCIO` | 422 | Solo puedes ver el menú de hoy. |

### 4.7 Eventos

No emite. **Consume** `menu.cambiado` (emitido por la SPEC 08 al cambiar el menú del día o un plato que está en él) para invalidar la caché.

## 5 · Casos de uso (`application/use-cases/`)

Puertos que reciben:

| Puerto | Símbolo | Origen | Métodos que usa |
|---|---|---|---|
| `RepositorioMenuCliente` | `REPOSITORIO_MENU_CLIENTE` | propio | `itemsDelDia(dia)` |
| `ConsultaConfiguracion` | `CONSULTA_CONFIGURACION` | SPEC 07 | `estadoPedidos(): { horaInicio, horaLimite, abiertos, telefonoAtencion }`; `porcionBebidaMl()` |
| `ConsultaNutricion` | `CONSULTA_NUTRICION` | SPEC 10 | `metasDelAlmuerzo(clienteId, dia, tx?)` |
| `AlmacenArchivos` | `ALMACEN_ARCHIVOS` | SPEC 02 | `urlPublica(clave)` |
| `RELOJ`, `CACHE` | — | SPEC 02 | — |

| Caso de uso | Entrada | Pasos | Errores |
|---|---|---|---|
| `ObtenerMenuDelDiaUseCase` | `{ actor, fecha? }` | 1. `hoy = reloj.hoyLima()`. 2. Si viene `fecha` y `fecha ≠ hoy` → 422 `REGLA_NEGOCIO`. 3. `items = cache.obtenerO("menu:" + hoy + ":cliente", 60, () => repo.itemsDelDia(hoy))`. 4. `estado = estadoPedidos()`: `horaLimitePedidos = estado.horaLimite`, `pedidosAbiertos = estado.abiertos` y `telefonoAtencion = estado.telefonoAtencion`, **fuera** de la caché del menú. 5. Presenta | 422 |
| `ObtenerPlatoUseCase` | `{ actor, id }` | Items de hoy (misma caché) → `buscarPlato` → `carbohidratoBase` → `opciones` → presenta | 404, 422 |
| `CalcularPorcionUseCase` | `{ actor, id, eleccion }` | 1. Items de hoy → `buscarPlato` (404). 2. `metas = metasDelAlmuerzo(actor.id, hoy)` → 409 si es `null`. 3. `resolverEleccion` (422). 4. `calcularPorcion(metas, eleccion, porcionBebidaMl())`. 5. Presenta `PorcionDto` | 404, 409, 422 |

El orden respeta el cerebro: la validación del DTO (422 `VALIDACION`) va antes que todo, en el controlador.

### 5.1 Puerto público `ServicioPorcion` (`application/public/servicio-porcion.ts`, símbolo `SERVICIO_PORCION`)

```ts
export interface ComponentePorcionCalculado {
  tipo: "menu" | "carbohidrato" | "bebida" | "ensalada";
  itemId: string;
  nombre: string;
  cantidad: number;
  unidad: "g" | "ml";
  kcal: number;
  proteinaG: number;
  carbohidratosG: number;
  grasaG: number;
  precioCentimos: number;
}

export interface PorcionCalculada {
  platoNombre: string;
  carbohidratoBase: { id: string; nombre: string };
  componentes: ComponentePorcionCalculado[];
  kcal: number;
  proteinaG: number;
  carbohidratosG: number;
  grasaG: number;
  precioCentimos: number;
}

export type FalloPorcion = "plato_fuera_del_menu" | "opcion_invalida" | "sin_control_de_hoy";

export interface ServicioPorcion {
  calcular(entrada: {
    clienteId: string;
    platoId: string;
    eleccion: { carbohidrato: string; bebida: string | null; ensalada: string | null };
    tx?: ContextoTransaccion;
  }): Promise<Resultado<PorcionCalculada, FalloPorcion>>;
}
```

- Hace lo mismo que `CalcularPorcionUseCase`, pero devuelve un `Resultado` (SPEC 02 §4) en lugar de lanzar: `plato_fuera_del_menu` (el plato no está activo en el menú de hoy), `opcion_invalida` (carbohidrato, bebida o ensalada fuera del menú o de otro tipo) y `sin_control_de_hoy` (`metasDelAlmuerzo` es `null`). Cada llamador traduce el fallo a su error: el endpoint de porción a 404 / 422 / 409 y `POST /pedidos` a 422 `PlatoFueraDelMenu`, 422 `OpcionInvalida` y 409 `SinControlDeHoy`. Lee el día con `Reloj.hoyLima()` y los ítems **sin caché** y con la `tx` del pedido, para que `POST /pedidos` (SPEC 13) revalide contra el estado real de la base y guarde copias de nombres, cantidades, macros y precios.
- `carbohidratoBase` (id y nombre) sirve a la SPEC 13 para describir los cambios del pedido ("<elegido> en vez de <base>").
- El tipo `menu` se mantiene aquí; la SPEC 13/15 lo mapea a `plato` en los DTO del admin.

## 6 · Endpoints

Todos con `@Roles("cliente")`. Prefijo `/api/v1`.

| Método | Ruta | Entrada | Salida | Éxito |
|---|---|---|---|---|
| `GET` | `/menu/del-dia?fecha=YYYY-MM-DD` | query `fecha` opcional | `MenuDelDiaDto` | 200 |
| `GET` | `/menu/platos/{id}` | `id` | `PlatoDto` | 200 |
| `POST` | `/menu/platos/{id}/porcion` | `PedirPorcionDto` | `PorcionDto` | 200 |

### 6.1 `ItemMenuDto` (**nuevo**)

| Campo | Tipo y límites |
|---|---|
| `id` | `^[a-z0-9-]{1,64}$` (UUID del plato) |
| `tipo` | `"menu" \| "carbohidrato" \| "bebida" \| "ensalada"` |
| `nombre` | string 1–80 |
| `icono` | `"general" \| "carbohidrato" \| "ensalada" \| "bebida"` (subconjunto de `ICONOS_PLATO`) |
| `fotoUrl` | URL ≤ 500 o `null`. `almacenArchivos.urlPublica(foto_clave)` si hay foto, si no `null` |
| `porCada100` | `{ kcal: 0–1000, proteinaG: 0–100, carbohidratosG: 0–100, grasaG: 0–100 }` (macros con 1 decimal) |
| `precioPor100Centimos` | entero ≥ 0, o `null` si tiene `porcionFija` |
| `porcionFija` | `{ cantidad: entero 1–5000, unidad: "g" \| "ml", precioCentimos: entero ≥ 1 }` o `null` |

Se eliminan `tinte`, `alergenos` e `ingredientes`.

### 6.2 `MenuDelDiaDto`

| Campo | Tipo y límites |
|---|---|
| `fecha` | `YYYY-MM-DD` (hoy en Lima) |
| `horaLimitePedidos` | `HH:mm` = `configuracion.hora_fin_pedidos` |
| `pedidosAbiertos` | boolean = `ConsultaConfiguracion.estadoPedidos().abiertos` (misma regla que `pedidosAbiertos` de `GET /config/entrega`, SPEC 07 §6.3) |
| `telefonoAtencion` | `^[0-9 ]{6,20}$` |
| `items` | ≤ 60 `ItemMenuDto`, en el orden de §4.5. Puede ser `[]` si hoy no hay menú |

| HTTP | `codigo` | Cuándo |
|---|---|---|
| 422 | `VALIDACION` | `fecha` mal escrita (`hoy`) |
| 422 | `REGLA_NEGOCIO` | `fecha` válida distinta de hoy: "Solo puedes ver el menú de hoy." |

### 6.3 `PlatoDto`

`ItemMenuDto` con `tipo: "menu"` más:

| Campo | Tipo y límites |
|---|---|
| `carbohidratoBase` | id del primer carbohidrato activo del menú por `orden` |
| `opciones` | `{ carbohidratos: 1–20 × Opcion, bebidas: 0–20 × Opcion, ensaladas: 0–20 × Opcion }` |

`Opcion` = `{ clave: id, etiqueta: string 1–80 }`.

| HTTP | `codigo` | Cuándo |
|---|---|---|
| 422 | `VALIDACION` | `id` con otro formato (`../x`) |
| 404 | `NO_ENCONTRADO` | "Ese plato no está en el menú de hoy." (inexistente, inactivo, de otro día o un ítem que no es plato, como el arroz) |
| 422 | `REGLA_NEGOCIO` | "Esa opción no está disponible para este plato." (hoy no hay ningún carbohidrato activo) |

### 6.4 `PedirPorcionDto` y `PorcionDto`

`PedirPorcionDto`: `{ carbohidrato: id, bebida: id \| null, ensalada: id \| null }` (los tres obligatorios; `null` = sin bebida / sin ensalada).

`PorcionDto`:

| Campo | Tipo y límites |
|---|---|
| `componentes` | 1–4 × `{ tipo, itemId: id, nombre: 1–80, cantidad: entero 0–5000 (cubre `porcionFija` hasta 5000), unidad: "g" \| "ml", kcal: entero 0–5000, precioCentimos: entero ≥ 0 }` |
| `kcal` | entero 0–10000 |
| `proteinaG`, `carbohidratosG`, `grasaG` | entero 0–2000 |
| `precioCentimos` | entero ≥ 0 (suma de las partes, sin delivery) |

| HTTP | `codigo` | Cuándo |
|---|---|---|
| 422 | `VALIDACION` | `id` o cuerpo inválidos (falta `carbohidrato`, tipos) |
| 404 | `NO_ENCONTRADO` | "Ese plato no está en el menú de hoy." |
| 409 | `CONFLICTO` | "Primero haz tu Control Diario Calórico de hoy." |
| 422 | `REGLA_NEGOCIO` | "Esa opción no está disponible para este plato." (id inexistente, fuera del menú de hoy, inactivo o de otro tipo, por ejemplo una bebida como carbohidrato) |

Errores comunes a las tres rutas: 401 sin sesión, 403 rol de equipo, 403 `CSRF_INVALIDO` en el `POST`.

## 7 · Infraestructura

### 7.1 `PrismaMenuClienteRepository.itemsDelDia(dia, tx?)`

```ts
(tx ?? prisma).platoDelMenu.findMany({
  where: {
    dia,
    activo: true,
    categoria: { base: true },
    plato: { eliminadoEn: null },
  },
  orderBy: [{ categoria: { orden: "asc" } }, { orden: "asc" }],
  select: {
    categoriaId: true,
    orden: true,
    plato: {
      select: {
        id: true, nombre: true, unidad: true, precioCentimos: true, porcionFija: true,
        proteinaG: true, carbohidratosG: true, grasaG: true, kcal: true, fotoClave: true,
      },
    },
  },
})
```

Una sola consulta con `JOIN` (`relationJoins`). `Decimal` → `number` en el mapeador.

### 7.2 Caché

| Clave | TTL | Contenido | Invalidación |
|---|---|---|---|
| `menu:<YYYY-MM-DD>:cliente` | 60 s | `ItemMenu[]` ya mapeados (sin horario). Clave distinta de la de `ConsultaCatalogo` (`menu:<dia>`, SPEC 08) porque guarda otra forma; las dos caen con el prefijo `menu:` | En el proceso que escribe (SPEC 08) y por el manejador de `menu.cambiado` en cada instancia (`cache.invalidar("menu:")`), idempotente con `eventos_procesados` |

El horario, el teléfono y la bebida vienen de `ConsultaConfiguracion`, que tiene su propia caché `config:` (SPEC 07). `pedidosAbiertos` se calcula en cada petición, nunca se cachea.

### 7.3 Controlador y presentadores

- `menu-cliente.controller.ts`: `@Controller("menu")`, `@Roles("cliente")`.
  - `GET del-dia` con `ConsultaMenuDto` (`fecha` opcional, `@Matches(/^\d{4}-\d{2}-\d{2}$/)` + fecha que existe).
  - `GET platos/:id` con `ParamIdDto` (`^[a-z0-9-]{1,64}$`).
  - `POST platos/:id/porcion` con `PedirPorcionDto` (`@Matches` en `carbohidrato`; `@ValidateIf(v => v !== null)` en `bebida` y `ensalada`), `@HttpCode(200)`.
- `menu-cliente.presenter.ts`: `ItemMenu` → `ItemMenuDto` (con `fotoUrl`); `PorcionCalculada` → `PorcionDto` (quita los macros por parte).
- Cabecera `Cache-Control: private, max-age=30` en `GET /menu/del-dia` y `GET /menu/platos/{id}`; `no-store` en la porción.

### 7.4 Módulo Nest

En `catalogo.module.ts` (creado en la SPEC 08) se agregan el controlador, los tres casos de uso, el repositorio y se exporta `SERVICIO_PORCION`. Importa `ConfiguracionModule` (SPEC 07) y `NutricionLecturaModule` (SPEC 10).

### 7.5 Colas

Ninguna. Solo el manejador del evento `menu.cambiado`.

## 8 · Rendimiento (guía de 31 puntos)

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 10 | Caché | `menu:<dia>` 60 s con deduplicación de cargas e invalidación por evento | Unitaria: 50 lecturas concurrentes = 1 consulta; tras `menu.cambiado`, la siguiente lectura va a la base |
| 08 | Sin N+1 | Una consulta con `JOIN` para todo el menú | Contador de consultas: 1 por carga de menú |
| 24 | Columnas necesarias | `select` de §7.1 (sin `creado_en`, `codigo`, etc.) | Revisión |
| 17 | Índices | `menus_dia_platos (dia, categoria_id, orden)` | `EXPLAIN ANALYZE` en la SPEC 18 |
| 03 | Sin llamadas duplicadas | El menú trae horario, teléfono y todos los ítems en una respuesta; la porción trae gramos, kcal y precio por parte | — |
| 09 | Compresión | El menú con 13 ítems supera 1 KB y sale comprimido (SPEC 02) | E2E con `Accept-Encoding: br` |

## 9 · Seguridad

- Rol `cliente` en las tres rutas; el `POST` con CSRF.
- Las metas salen del control del **propio** actor; ningún id de cliente viaja en la ruta ni en el cuerpo.
- Precios, gramos y kcal los calcula el servidor; el cuerpo solo lleva ids. `POST /pedidos` vuelve a calcular con `ServicioPorcion` (nunca confía en una porción enviada por la web).
- Ids validados por patrón antes de consultar.
- `fotoUrl` siempre sale del `AlmacenArchivos` (sin rutas armadas con datos del cliente). Las fotos de platos son públicas (SPEC 02 §6.8).
- Las alergias del perfil ya no bloquean platos. El aviso a cocina lo hace el pedido (SPEC 13) copiando las alergias como texto. Los textos legales de la web (`terminos.ts`) ya advierten de trazas.

## 10 · Uso en las webs

### 10.1 Endpoints y TODO

| Endpoint | Archivo de `ambrosia-frontend` que lo consumirá | `// TODO:` que se resuelve |
|---|---|---|
| `GET /menu/del-dia`, `GET /menu/platos/{id}`, `POST /menu/platos/{id}/porcion` | `src/modulos/menu/infraestructura/http/repositorio-menu-http.ts` (nuevo, SPEC 19) con `mappers/mapeador-menu.ts` actualizado | `src/modulos/menu/infraestructura/fabrica-repositorio-menu.ts:6` — "devolver crearRepositorioMenuHttp() (GET /menu/del-dia, GET /menu/platos/{id}, POST /menu/platos/{id}/porcion) cuando USAR_MOCKS sea false (SPEC 16)." |

### 10.2 Cambios del contrato `ambrosia-frontend/src/api/menu.contrato.ts` (se hacen en la SPEC 19)

| Cambio | Antes | Después |
|---|---|---|
| `TINTES_PLATO` y `tinte` | enum de 4 tintes, `tinte` nullable en el ítem | Se eliminan |
| `alergenos` | `array(esquemaNombreIngrediente).max(20)` | Se elimina (y el import de `perfil.contrato`) |
| `ingredientes` | `array(string 1–40).min(1).max(30)` | Se elimina |
| `icono` | `enum(ICONOS_PLATO)` (8 valores) | Se mantiene el enum; el backend solo envía `general`, `carbohidrato`, `ensalada`, `bebida` |
| `precioPor100Centimos` | `esquemaCentimos` | `esquemaCentimos.nullable()` (`null` con porción fija) |
| `porcionFija` | no existe | `z.object({ cantidad: z.number().int().min(1).max(5000), unidad: z.enum(UNIDADES_PORCION), precioCentimos: z.number().int().min(1) }).nullable()` |
| `fotoUrl` | `z.url().max(500).nullable()` | Igual (ahora con valor real cuando el admin sube la foto) |
| `PlatoDto.carbohidratoBase` | elegido por el plato, o el primero sin alérgenos | Primer carbohidrato activo del menú |
| `PlatoDto.opciones` | filtradas por alergias | Todas las del menú de hoy |
| Prueba de contrato | `refine` del dominio: carbohidrato base entre las opciones | Se mantiene |

### 10.3 Lo que eso implica en el módulo `menu` de la web (SPEC 19)

| Capa | Archivo | Cambio |
|---|---|---|
| dominio | `dominio/plato.ts` | Quitar `TINTES_PLATO`, `tinte`, `alergenos`, `ingredientes` del tipo y del esquema Zod; `precioPor100Centimos` nullable; agregar `porcionFija` |
| dominio | `dominio/reglas-alergias.ts` | Se borra (con su prueba en `tests/dominio/reglas-menu.test.ts`) |
| dominio | `dominio/error-plato.ts` | Se borra `PlatoNoDisponible` |
| dominio | `dominio/menu-del-dia.ts` | Quitar `disponible` y `alergenosEncontrados` de `PlatoEnMenu` |
| aplicación | `aplicacion/obtener-menu-del-dia.ts` | Ya no recibe alergias ni marca platos no disponibles |
| aplicación | `aplicacion/obtener-detalle-plato.ts` | Ya no lanza `PlatoNoDisponible` |
| componentes | `componentes/tarjeta-menu-no-disponible.tsx` | Se borra; la grilla muestra siempre `tarjeta-menu.tsx` |
| componentes | `componentes/pantalla-detalle-plato.tsx` | Quitar la rama de `PlatoNoDisponible` (líneas 142–148) |
| componentes | `componentes/foto-plato.tsx` | Quitar `TINTES` y `tintesPorClave`; usar un solo tinte de respaldo del tema. La foto se sigue mostrando con `ImagenConRespaldo` (`next/image`, ya existente) desde `fotoUrl`, con `NEXT_PUBLIC_URL_FOTOS` / origen de la API en `images.remotePatterns` e `img-src` |
| componentes | `componentes/menu.textos.ts` | Quitar `noDisponible` (líneas 24 y 79–80) |
| componentes | hooks `use-menu-del-dia.ts`, `use-detalle-plato.ts`, `claves-consulta.ts` | Quitar las alergias de la clave y de los parámetros |
| estilos | `src/styles/tokens/colors.ts` y `styles/index.ts` | Quitar los tintes por plato si no los usa nadie más |
| detalle | sección de porción | Mostrar "Ensalada mediana · 150 g · S/ 3.00" con el precio fijo; la bebida en 250 ml |
| pruebas | `tests/fakes/repositorio-menu-fake.ts`, `tests/aplicacion`, `tests/componentes/pantallas-menu.test.tsx` | Actualizar datos sin alérgenos ni tintes |
| otros | `pedido/componentes/plato-agregado.ts`, `pedido/dominio/pedido-en-curso.ts`, `pago/componentes/*` | Revisar los usos de `alergias` del menú; las del perfil siguen viajando al pedido como texto |

## 11 · Pruebas

### 11.1 Datos de prueba (platos de la semilla del admin, por 100)

| Ítem | Tipo | P | C | G | kcal | Precio | Porción fija |
|---|---|---|---|---|---|---|---|
| Seco de pollo | menu | 15.4 | 8 | 4.9 | 138 | 690 / 100 g | — |
| Lomo saltado | menu | 11.6 | 7.4 | 3.3 | 106 | 720 / 100 g | — |
| Crema de zapallo | menu | 1 | 8 | 1 | 45 | 520 / 100 g | — |
| Arroz blanco | carbohidrato | 3 | 28 | 0 | 124 | 400 / 100 g | — |
| Camote sancochado | carbohidrato | 2 | 20 | 0 | 88 | 420 / 100 g | — |
| Quinua cocida | carbohidrato | 4 | 21 | 2 | 118 | 600 / 100 g | — |
| Ensalada mediana | ensalada | 1 | 3.3 | 0 | 17 | 300 la porción | 150 g |
| Ensalada grande | ensalada | 1 | 3.3 | 0 | 17 | 500 la porción | 300 g |
| Chicha morada con stevia | bebida | 0 | 3 | 0 | 12 | 160 / 100 ml | — |
| Limonada con stevia | bebida | 0 | 2 | 0 | 8 | 140 / 100 ml | — |
| Maracuyá natural | bebida | 1 | 11 | 0 | 48 | 160 / 100 ml | — |

`porcion_bebida_ml = 250`.

### 11.2 Unitarias de la porción (números recalculados con las reglas nuevas)

**Caso de referencia de Carlos (guía): almuerzo 967 kcal** (control `alta` + correr 60 min sobre 85.5 kg, SPEC 10 §11.2 A → metas `{ kcal: 967, proteinaG: 55, carbohidratosG: 114, grasaG: 32 }`).

Seco de pollo + arroz blanco + chicha morada + ensalada mediana:

| Parte | Cantidad | kcal | Precio (céntimos) | Cálculo |
|---|---|---|---|---|
| Seco de pollo | 355 g | 490 | 2450 | `55 / 15.4 × 100 = 357.1 → 355`; `690 × 3.55 = 2449.5 → 2450` |
| Arroz blanco | 260 g | 322 | 1040 | cubiertos `28.4 + 4.95 + 7.5 = 40.85`; `(114 − 40.85) / 28 × 100 = 261.25 → 260` |
| Chicha morada | 250 ml | 30 | 400 | `porcion_bebida_ml`; `160 × 2.5` |
| Ensalada mediana | 150 g | 26 | 300 | porción fija y su precio |
| **Total** | | **868** | **4190** | P 64 · C 114 · G 17 |

Otros casos con las mismas metas:

| Elección | Cantidades | Total kcal | P / C / G | Precio |
|---|---|---|---|---|
| Seco + arroz, sin bebida ni ensalada | 355 g · 305 g | 868 | 64 / 114 / 17 | 3670 (2450 + 1220) |
| Lomo + camote + limonada + ensalada grande | 475 g · 320 g · 250 ml · 300 g | 856 | 65 / 114 / 16 | 5610 (3420 + 1340 + 350 + 500) |
| Crema de zapallo + quinua (plato acotado a 600 g) | 600 g · 315 g | 642 | 19 / 114 / 12 | 5010 (3120 + 1890) |
| Seco + arroz con `proteinaG: 1` (plato al mínimo) | 80 g · 385 g | 588 | 24 / 114 / 4 | 2090 (550 + 1540) |
| Seco + arroz + chicha con `porcionFija 300 ml` a 250 + ensalada mediana | 355 g · 255 g · 300 ml · 150 g | 868 | 64 / 114 / 17 | 4020 |

**Carlos de la semilla (85 kg, almuerzo 964)**, metas `{ kcal: 964, proteinaG: 54, carbohidratosG: 115, grasaG: 32 }` (SPEC 10 §11.2 B):

| Elección | Cantidades | Total kcal | P / C / G | Precio |
|---|---|---|---|---|
| Seco + arroz + chicha + ensalada mediana | 350 g · 265 g · 250 ml · 150 g | 867 | 63 / 115 / 17 | 4180 (2420 + 1060 + 400 + 300) |
| Seco + arroz | 350 g · 310 g | 867 | 63 / 115 / 17 | 3660 |
| Seco + quinua + maracuyá + ensalada grande | 350 g · 235 g · 250 ml · 300 g | 931 | 69 / 115 / 22 | 4730 |

**Reglas sueltas**

- Todas las cantidades sin porción fija son múltiplo de 5.
- `precioDeCantidad` (precio por 100): `520 × 285 g → 1480`; `90 × 155 g → 140`.
- `metasDesdeKcal(1000)` → `{ kcal: 1000, proteinaG: 63, carbohidratosG: 125, grasaG: 28 }`.
- `metas.kcal` 0 o 10.5 → error de dominio.
- Carbohidrato con 0 g de carbohidratos por 100 → 0 g.
- Plato sin proteína pero con kcal → `metas.kcal × 50 % / kcal × 100`; sin proteína ni kcal → 80 g.
- Cambiar el carbohidrato cambia sus gramos y el precio.

### 11.3 Reglas del menú

- `itemsDelMenu` descarta ítems inactivos (pescado de la semilla), platos eliminados y categorías no base; ordena plato → carbohidrato → ensalada → bebida y por `orden`.
- `carbohidratoBase` = primer carbohidrato activo; sin carbohidratos → `ErrorOpcionInvalida`.
- `resolverEleccion`: bebida enviada como carbohidrato → 422; id de otro día → 422; `bebida: null` y `ensalada: null` → válido.
- Mapeo categoría → `tipo` / `icono` de §4.2; `precioPor100Centimos` `null` con porción fija.

### 11.4 Integración

- `itemsDelDia` sobre la semilla de hoy: 3 platos activos (pescado inactivo; 4 menús en la semilla), 3 carbohidratos, 2 ensaladas y 3 bebidas → 11 ítems, una sola consulta.
- Caché: con `menu.cambiado` entregado, la instancia invalida `menu:` una sola vez aunque el evento llegue dos veces.
- `ServicioPorcion.calcular` dentro de una `tx` ve un plato desactivado en esa misma `tx` (sin caché) y devuelve `{ ok: false, error: "plato_fuera_del_menu" }`; sin control de hoy devuelve `{ ok: false, error: "sin_control_de_hoy" }`; con datos válidos, la fila "Carlos de la semilla" de §11.2 en `valor`.

### 11.5 E2E (Supertest, Carlos de la semilla)

- `GET /menu/del-dia` → valida contra el **nuevo** esquema Zod de §10.2; `fecha` = hoy, `horaLimitePedidos "11:00"`, `pedidosAbiertos true` (`ignorar_horario` en demo), `telefonoAtencion "123 123 123"`, sin `tinte`/`alergenos`/`ingredientes`, todos con `fotoUrl: null`.
- Con `ignorar_horario = false` y `hora_fin_pedidos = "00:00"` → `pedidosAbiertos false`.
- `?fecha=hoy` → 422 `VALIDACION`; `?fecha=<mañana>` → 422 `REGLA_NEGOCIO`.
- `GET /menu/platos/<seco>` → `carbohidratoBase` = arroz, 3 carbohidratos, 3 bebidas, 2 ensaladas. Arroz como plato → 404; `../x` → 422; pescado (inactivo) → 404.
- `POST .../porcion` seco + arroz + chicha + ensalada mediana → la fila "Carlos de la semilla" de §11.2 (precio 4180).
- Cliente sin control de hoy → 409 "Primero haz tu Control Diario Calórico de hoy."; bebida como carbohidrato → 422 `REGLA_NEGOCIO`; plato inexistente → 404; sin CSRF → 403.

## 12 · Criterios de aceptación

1. Las tres rutas responden el contrato nuevo de §6 y §10.2.
2. Ningún DTO del cliente lleva `tinte`, `alergenos` ni `ingredientes`, y ninguna regla filtra por alergias.
3. La ensalada usa la porción fija del admin y su precio; la bebida usa `porcion_bebida_ml` a precio por 100 ml (o su porción fija).
4. Los números de §11.2 salen exactos.
5. `ServicioPorcion` está en `application/public/` y lo puede usar la SPEC 13 con su `tx`.
6. `menu:<dia>` se invalida al recibir `menu.cambiado`.
7. `pnpm verificar`, `pnpm test:integracion` y `pnpm test:e2e` en verde; cobertura ≥ 90 % en `domain` y `application` de la parte cliente de `catalogo`.

## 13 · Supuestos y pendientes

| # | Tema | Decisión o pendiente |
|---|---|---|
| S-12.1 | `fecha` distinta de hoy | 422 `REGLA_NEGOCIO` "Solo puedes ver el menú de hoy." (el mock la ignoraba). Si la web envía la fecha de un día anterior tras la medianoche, debe recargar |
| S-12.2 | Porción fija en plato o carbohidrato | Si el admin pone `porcionFija` a cualquier ítem, **manda**: se usa esa cantidad y ese precio, sin fórmula |
| S-12.3 | Ensalada sin porción fija | Se usa 150 g a precio por 100 g. Se recomienda que la SPEC 08 exija `porcionFija` en las ensaladas |
| S-12.4 | Carbohidrato base | Primer carbohidrato activo del menú por `orden`; el plato ya no tiene su carbohidrato preferido |
| P-12.1 | Precios del admin | Decidido: `precio_centimos` es por 100 g/ml, o por porción si hay `porcionFija`, como define el admin, y la semilla demo usa los precios del admin. Los números de §11 son la referencia para todas las specs (la SPEC 13 se alinea con ellos). Con esos precios el almuerzo de Carlos cuesta S/ 41.90, cerca del doble del mock (S/ 23.50): **el dueño revisa los precios reales** (pendiente P4 del cerebro) |
| P-12.2 | Límites de gramos | 80–600 g el plato y 0–500 g el carbohidrato, como en el mock. Confirmar con el dueño |
| P-12.3 | Puerto de configuración | Se usan `estadoPedidos()` y `porcionBebidaMl()` de `ConsultaConfiguracion` (SPEC 07 §7.4, SPEC 02 §5.1) |
| P-12.4 | Evento | El nombre `menu.cambiado` y su emisión salen de la SPEC 08 |
