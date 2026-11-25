# SPEC 07 · Platos y calorías

> Estado: **implementada** (21-nov-2026) · Depende de: 05 · Guía: `specs/00-guia-specs.md` · Diseño: "Platos y calorías"
>
> **Reemplazada en parte por la SPEC 24** (25-nov-2026): platos por 100 g / 100 ml, sin componentes, intercambios, ingredientes, alérgenos, vista previa ni postres; formulario nuevo.

## 1 · Objetivo

El administrador (nutricionista) mantiene el catálogo de platos, carbohidratos, ensaladas y bebidas con sus componentes nutricionales y su precio, para que el servidor calcule la porción de cada cliente.

## 2 · Alcance

**Entra:** recurso `platos`, módulo `platos`, `/platos` (tabla + ventana de crear/editar + vista de solo lectura reutilizable por Menú del día).
**No entra:** fotos de platos.

## 3 · Roles

Solo `administrador`.

## 4 · Pantalla (diseño)

- Texto: "Catálogo de platos, carbohidratos, ensaladas y bebidas, con sus componentes nutricionales y su precio por 100 g (250 ml en bebidas)." Botón principal "Crear plato".
- Tabla paginada: Código · Nombre del plato · Cantidad · KCAL · PROT · CARBOH · GRASA · Servicio · Categoría · Precio · Editar.
- Ventana "Crear plato / Editar plato":
  - Nombre, Categoría, Precio base (porción estándar), Ingredientes y alérgenos (chips).
  - Componentes · porción estándar ("Edita los gramos: las kcal se recalculan"): Componente · Gramos · Kcal/100 g · Kcal · Prot. · Carbos · Grasa, con fila Total.
  - Intercambios permitidos (de → a) y nota "Al cambiar, la porción se recalcula para mantener las kcal del cliente."
  - Resumen: kcal de la porción estándar y P/C/G.
  - Vista previa "cliente de N kcal": "Así lo verá el cocinero (sin bebida de N kcal)" con gramos por componente.
  - Confirmación al guardar.
- Celular: la tabla muestra Nombre, Precio y Editar; la ventana es pantalla completa.

## 5 · Contrato (`src/api/platos.contrato.ts`)

- `PlatoCatalogoDto = { id, codigo (PLA000), nombre, categoria: "plato" | "carbohidrato" | "ensalada" | "bebida", servicio: "almuerzo", cantidadBase (g o ml), unidad: "g" | "ml", precioCentimos, ingredientes: string[], alergenos: string[], componentes: ComponenteDto[], intercambios: IntercambioDto[], totales: { kcal, proteinaG, carbohidratosG, grasaG } }`.
- `ComponenteDto = { nombre, gramos, kcalPor100g, proteinaPor100g, carbohidratosPor100g, grasaPor100g }` (las kcal y macros por componente las calcula el servidor).
- `PreviaPorcionDto = { kcalCliente, kcalBebida, componentes: { nombre, gramos }[] }`.
- Endpoints: `GET /admin/platos?pagina=&categoria=&q=`, `GET /admin/platos/{id}`, `POST /admin/platos`, `PUT /admin/platos/{id}`, `POST /admin/platos/{id}/previa-porcion` (`{ kcalCliente }`).

## 6 · Servidor mock

`db.platos` con la semilla del diseño (`PLA001`… con `// TODO:` de la BD); `calculos/totales-plato.ts` y `calculos/porcion-en-gramos.ts` (escala los gramos para llegar a las kcal del cliente, manteniendo las kcal al intercambiar); código correlativo; nombre único por categoría (409).

## 7 · Dominio, aplicación, infraestructura

Entidad `PlatoCatalogo`, esquema del formulario (nombre 2–80, gramos 1–2000, precio > 0, hasta 20 componentes), puerto `RepositorioPlatos`; casos `listarPlatos`, `obtenerPlato`, `crearPlato`, `editarPlato`, `previsualizarPorcion`. El dominio **no** recalcula kcal: muestra lo que devuelve el servidor (la ventana pide la previa al servidor al cambiar gramos, con espera de 300 ms).

## 8 · Barril

`PantallaPlatos`, `VentanaDetallePlato` (solo lectura, para Menú del día) y `usePlatosDelCatalogo`.

## 9 · Pruebas

Totales y porción en el mock, validaciones, handler (409, 403), ventana (editar gramos → recalcula), paginación, responsive.

## 10 · Criterios de aceptación

- Crear un plato lo agrega con el siguiente código y se puede editar.
- La vista previa muestra los gramos para el cliente de referencia.

## 11 · Backend

`BACKEND.md` §5 Platos. Es la fuente de `GET /menu/del-dia` y del cálculo de porción de la web del cliente (`POST /menu/platos/{id}/porcion`).

## 12 · Pendientes

- Kcal del "cliente de referencia" de la vista previa (el diseño usa un valor fijo): ¿se elige en la ventana?
- Lista cerrada de alérgenos o texto libre.
