# SPEC 22 · Menú agrupado y pedidos asignados

> Estado: **implementada en mock** (24-nov-2026) · Depende de: 05, 14, 21 · Guía: `specs/00-guia-specs.md` · Cerebro: §3, §5, §11, §12.3

## 1 · Objetivo

El menú se ordena por grupos que se abren de a uno. En escritorio, el usuario (avatar y nombre) queda arriba a la derecha, junto a la fecha. El administrador ve en una tabla los pedidos de hoy asignados a repartidores, en qué estado están y quién los tomó, y puede filtrar por repartidor.

## 2 · Alcance

**Entra:**

- Menú lateral y panel ☰ en acordeón.
- Botón de usuario en el encabezado desde 1350 px. Sale del pie del menú lateral.
- Recurso `GET /admin/entregas/asignados`.
- Módulo `seguimiento-entregas` y ruta `/pedidos-asignados`.

**No entra:**

- Reasignar o desasignar un repartidor.
- Ver pedidos asignados de otros días desde la pantalla. El contrato acepta `dia`, pero la pantalla no tiene selector.
- Mapa de seguimiento.

## 3 · Roles

`/pedidos-asignados` es solo del `administrador`. Los grupos del menú se arman con las secciones que cada rol ya puede ver:

- `cocinero`: el grupo Cocina.
- `repartidor`: el grupo Entregas, solo con Mis entregas.

## 4 · Contrato de API (`src/api/entregas.contrato.ts`)

- `esquemaConsultaPedidosAsignadosDto = { dia?, repartidorId? }`.
- `PedidoAsignadoDto`, `ResumenRepartidorDto` y `PedidosAsignadosDto` (detalle en `BACKEND.md` §15).
- `ENDPOINTS.entregas.asignados = GET /admin/entregas/asignados`.

## 5 · Servidor mock

`handlerEntregas.asignados` responde así:

- Exige el rol administrador.
- Toma los pedidos del día que tienen repartidor y están `en_camino` o `entregado`.
- Saca `asignadoEn` y `entregadoEn` de `historialEstados`.
- Ordena del más reciente al más antiguo.
- Resume cada repartidor activo, y también los inactivos que tengan pedidos ese día.
- Si recibe `repartidorId`, filtra los pedidos y los totales, pero el resumen sigue mostrando a todos los repartidores.

## 6 · Dominio

`dominio/pedido-asignado.ts` tiene:

- Los tipos del recurso.
- `INTERVALO_SONDEO_MS` (15 s).
- El filtro `{ repartidorId | null }`. Se lee y se escribe en la URL (`?repartidor=`) con Zod y se ignoran los valores inválidos.

El puerto es `RepositorioPedidosAsignados`.

## 7 · Aplicación

`listarPedidosAsignados(repositorio, filtro)`.

## 8 · Infraestructura

- `mappers/mapeador-pedidos-asignados.ts`: valida con el contrato.
- `mocks/repositorio-pedidos-asignados-mock.ts`: lleva `// TODO: GET /admin/entregas/asignados`.
- `fabrica-repositorio-pedidos-asignados.ts`.

## 9 · Componentes y rutas

### Grupos del menú

`navegacion/secciones-navegacion.ts` define `gruposNavegacion`, `seccionesSinGrupo`, `agruparSecciones` y `grupoDeSeccion`:

- Dashboard va suelto arriba.
- **Pedidos**: Pedidos, Pagos por confirmar.
- **Cocina**: Cocina, Producción del día.
- **Entregas**: Asignar entregas, Pedidos asignados, Mis entregas.
- **Catálogo**: Menú del día, Platos y calorías.
- **Clientes**: Clientes, Suscripciones.
- **Administración**: Usuarios y roles, Configuración.
- Cerrar sesión va suelto al final.

### Acordeón

`navegacion/grupo-menu.tsx` es un botón con `aria-expanded` y un `Collapse` de MUI:

- Solo hay un grupo abierto a la vez. Al cambiar de ruta se abre el grupo de la sección activa.
- Un grupo cerrado muestra la suma de las insignias de sus secciones.

### Usuario en el encabezado

`shared/componentes/ranura-encabezado.tsx` define `ProveedorRanuraEncabezado` y `useRanuraEncabezado`:

- `EncabezadoAdmin` pinta el contenido de la ranura a la derecha de la fecha.
- Desde 1350 px, `EstructuraAdmin` llena la ranura con `MenuUsuario`.
- Si la pantalla no tiene encabezado, la estructura pinta el botón arriba a la derecha (`data-testid="usuario-sin-encabezado"`).
- Por debajo de 1350 px no cambia nada: el botón sigue en la barra superior.

### Pantalla `/pedidos-asignados`

- Encabezado con fecha.
- Indicadores «En camino» y «Entregados».
- Chips por repartidor con su cantidad, más «Todos».
- Tabla con estas columnas: pedido (enlace al detalle), cliente y plato, dirección, franja, repartidor, estado, hora asignado y hora entregado.
- Estado vacío, estado de error con reintento y sondeo cada 15 s.

## 10 · Pruebas

- **Contrato:** endpoint y esquemas.
- **Handler:** 401 y 403, orden, horas, resumen por repartidor, filtro, inactivos, asignación nueva y 422.
- **Dominio:** filtro de URL.
- **Caso de uso:** con un fake.
- **Adaptador mock y mapeador.**
- **Pantalla:** tabla, chips y filtro por URL, repartidor sin pedidos, día sin asignaciones y error.
- **Navegación:** grupos por rol; acordeón con uno abierto a la vez; grupo de la ruta abierto; insignia del grupo cerrado; usuario fuera del menú lateral y a la derecha de la fecha en 1350 y 1536 px; Cerrar sesión al final.
- **`shared`:** ranura de `EncabezadoAdmin`.

## 11 · Criterios de aceptación

- [x] Dashboard queda arriba sin grupo y Cerrar sesión al final. Los grupos se abren de a uno.
- [x] Desde 1350 px el usuario aparece a la derecha de la fecha y ya no está en el pie del menú lateral.
- [x] `/pedidos-asignados` lista los pedidos de hoy con su repartidor y su estado, y filtra por repartidor.
- [x] `pnpm verificar` en verde.
- [ ] Revisión visual en navegador a 375 / 768 / 1280 / 1350 / 1536 px.

## 12 · Backend

`BACKEND.md` §15 · Pedidos asignados.
