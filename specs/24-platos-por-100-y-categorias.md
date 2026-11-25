# SPEC 24 · Platos por 100 g y categorías del menú

> Estado: **implementada en mock** (25-nov-2026) · Depende de: 07, 08 · Guía: `specs/00-guia-specs.md` · Cerebro: §11, §12.3

## 1 · Objetivo

Todo plato, carbohidrato y ensalada se expresa **por 100 g** y toda bebida **por 100 ml**, con el precio de esa base. «Crear plato» y «Editar plato» siguen el diseño entregado por el dueño. Se quitan los postres. En el Menú del día el administrador puede **agregar una categoría** (por ejemplo, Desayunos o Postres en el futuro).

## 2 · Alcance

**Entra:**

- `/platos`: la columna «Cantidad» muestra solo `100 g` o `100 ml`; kcal, proteína, carbohidratos, grasa y precio son por esa base.
- Formulario Crear/Editar como el diseño: Código (solo lectura), Nombre del plato, Servicio, Categoría, tabla «Componentes nutricionales» (Proteínas, Carbohidratos, Grasa con Kcal y Gramos, y fila Total), Precio S/ y la nota «El precio debe ser equivalente a 100 g de esta comida.» (100 ml si la categoría usa ml).
- Solo se escriben gramos; las kcal se calculan (proteína × 4, carbohidratos × 4, grasa × 9) y se muestran en solo lectura.
- La categoría `plato` se muestra como «Menú».
- Quitar todo lo relacionado a postres.
- Quitar del plato: componentes por ingrediente, intercambios, ingredientes, alérgenos y vista previa de porción.
- `/menu-del-dia`: botón «Agregar categoría» (nombre + unidad g/ml). Crea la categoría de plato y su sección del menú.

**No entra:**

- Editar, renombrar o borrar categorías (las 4 base no se borran).
- Que una categoría nueva llegue a pedidos, cocina, producción o a la web del cliente.
- Otros servicios además de Almuerzo.

## 3 · Roles

Solo `administrador`, igual que las SPEC 07 y 08.

## 4 · Contrato

- `platos.contrato.ts`: `GuardarPlatoDto = { nombre, servicio: "almuerzo", categoria, precioCentimos, proteinaG, carbohidratosG, grasaG }` (gramos 0–100, un decimal, suma ≤ 100). `PlatoCatalogoDto` con `cantidadBase: 100`, `unidad` y `totales` (`kcal`, gramos y kcal por macro). `CategoriaPlatoDto = { id, nombre, unidad, base }`. Se quitan `CATEGORIAS_PLATO`, componentes, intercambios, previa y sus constantes.
- Nuevos endpoints: `GET /admin/platos/siguiente-codigo`, `GET /admin/categorias-plato`, `POST /admin/categorias-plato`. Se quita `POST /admin/platos/previa`.
- `menu-del-dia.contrato.ts`: `SECCIONES_MENU` desaparece; la sección lleva `id` = id de categoría y `unidad`; el menú trae entre 1 y 30 secciones.

## 5 · Servidor mock

- `db.categoriasPlato` (semilla `seeds/categorias-plato.ts`) y `db.menusDelDia[dia][idCategoria]`. La base valida que cada plato apunte a una categoría existente.
- `calculos/plato.ts`: `calcularTotalesPlato` (4/4/9) y `construirPlatoCatalogo(id, codigo, datos, unidad)`.
- `handlers/platos.ts`: `siguienteCodigo`, categoría inexistente → 422 `REGLA_NEGOCIO` con `campos.categoria`.
- `handlers/categorias-plato.ts`: `listar`, `crear` (id = `slugCategoria(nombre)`, 409 por nombre repetido, máximo 30).
- `handlers/menu-del-dia.ts`: secciones desde `db.categoriasPlato` con nombres y notas de `reglas/secciones-menu.ts` (`infoSeccionMenu`); sección inexistente → 404.
- Semilla de platos con macros por 100 g / 100 ml y precio por 100 (derivados de la semilla anterior).

## 6 · Dominio (`modulos/platos/dominio/plato.ts`)

`PlatoCatalogo`, `CategoriaPlato`, `esquemaDatosPlato`, `esquemaDatosCategoria`, `calcularKcalMacros`, `sumaMacros`, `etiquetaCantidad` (siempre `100 g`/`100 ml`) y `unidadDeCategoria`. Puertos `RepositorioPlatos` (con `siguienteCodigo`) y `RepositorioCategoriasPlato`.

## 7 · Aplicación

`obtenerSiguienteCodigo`, `listarCategoriasPlato`, `crearCategoriaPlato`. Se borra `previsualizarPlato`.

## 8 · Infraestructura

Mapeadores `aSiguienteCodigo`, `aCategoriaPlato`, `aCategoriasPlato`; adaptador `repositorio-categorias-plato-mock.ts` y su fábrica (con `// TODO:` para http).

## 9 · Componentes

- `formulario-plato.tsx` rehecho + `tabla-macros-plato.tsx`.
- `ventana-crear-categoria.tsx`, exportada por `platos` y usada por `menu-del-dia`.
- `pantalla-platos.tsx`: chips y nombre de categoría desde `useCategoriasPlato`.
- `ventana-detalle-plato.tsx`: macros y kcal por 100 g/ml, precio por 100.
- Se borran `componentes-plato-editables.tsx`, `intercambios-plato-editables.tsx`, `previa-porcion.tsx` y `use-previa-plato.ts`.

## 10 · Pruebas

Dominio, casos de uso con fakes, adaptadores mock, pantalla de platos (formulario del diseño, kcal en vivo, nota 100 ml, suma > 100), ventana de categoría, handlers de platos, categorías y menú del día (sección nueva vacía, 422 por categoría), pantalla del menú («Agregar categoría»).

## 11 · Criterios de aceptación

- [x] La columna Cantidad dice `100 g` o `100 ml`; el precio es por esa base.
- [x] Crear y Editar plato se ven como el diseño; el código es de solo lectura.
- [x] Las kcal se recalculan al escribir gramos; el total suma kcal y gramos.
- [x] No hay postres en código, datos ni pantallas.
- [x] «Agregar categoría» crea una sección vacía en el Menú del día y la categoría aparece en Platos.
- [x] `pnpm verificar` en verde.

## 12 · Backend

`BACKEND.md` §5 y §6.

## 13 · Supuestos y pendientes

- La suma de gramos de macros no puede pasar de 100 (no cabe más en 100 g).
- Una categoría nueva usa como sección su propio nombre y una nota genérica.
- Pendiente: cómo calcula la web del cliente la porción con platos por 100 g, y cómo llegan las categorías nuevas a pedidos, cocina y producción.
