# SPEC 05 · Navegación y estructura por rol

> Estado: **implementada** (21-nov-2026) · Depende de: 04 · Guía: `specs/00-guia-specs.md` · Cerebro: §5, §10 · Diseño: menú lateral, barra superior y menú desplegable

## 1 · Objetivo

Con sesión, cada rol ve su menú y todas sus rutas existen (con "Disponible pronto" hasta su spec), en celular, tablet, escritorio y 2xl.

## 2 · Alcance

**Entra:** módulo `navegacion` (solo `componentes/`), layout `(admin)`, páginas provisionales con `RequiereRol`, "Saltar al contenido", cierre de sesión con confirmación.
**No entra:** contadores reales de las insignias (ranura en `null` hasta la SPEC 16).

## 3 · Componentes (`modulos/navegacion/componentes/`)

```
├─ secciones-navegacion.ts   # LISTA ÚNICA: id, etiqueta, ícono Lucide, ruta, roles, bloqueada, claveContador
├─ seccion-activa.ts         # obtenerSeccionActiva(ruta) (prefijos: /pedidos/* activa Pedidos)
├─ estructura-admin.tsx      # decide la forma según useDispositivo()
├─ menu-lateral.tsx          # desde 1350 px (272 px): logo, secciones, pie con avatar + nombre + rol, Cerrar sesión
├─ barra-superior.tsx        # celular, tablet y escritorio: 56 px, logo + botón ☰
├─ menu-desplegable.tsx      # celular, tablet y escritorio: panel bajo la barra con secciones, usuario y Cerrar sesión
├─ item-menu.tsx             # 46 px, radio 14, activo con activo-suave y ícono naranja, insignia opcional
├─ encabezado-pagina.tsx     # título de la pantalla + fecha larga de Lima
├─ saltar-al-contenido.tsx
└─ navegacion.textos.ts
```

Secciones (orden del diseño):

| id            | Etiqueta            | Roles                                                                     |
| ------------- | ------------------- | ------------------------------------------------------------------------- |
| dashboard     | Dashboard           | administrador                                                             |
| pedidos       | Pedidos             | administrador                                                             |
| pagos         | Pagos por confirmar | administrador (insignia)                                                  |
| menuDelDia    | Menú del día        | administrador                                                             |
| platos        | Platos y calorías   | administrador                                                             |
| clientes      | Clientes            | administrador                                                             |
| suscripciones | Suscripciones       | administrador (bloqueada: aviso "Suscripciones estará disponible pronto") |
| cocina        | Cocina              | administrador, cocinero (insignia)                                        |
| asignar       | Asignar entregas    | administrador (insignia)                                                  |
| produccion    | Producción del día  | administrador, cocinero                                                   |
| usuarios      | Usuarios y roles    | administrador                                                             |
| configuracion | Configuración       | administrador                                                             |
| misEntregas   | Mis entregas        | repartidor                                                                |

- El pie muestra nombre e iniciales del usuario y el nombre de su rol ("Administrador"; "Cocinero"; "Repartidor"). Desde la SPEC 21 el pie y la barra superior abren el menú de usuario (Mi perfil / Cerrar sesión), y "Cerrar sesión" va también justo debajo de la última sección del menú.
- Los íconos se eligen de Lucide equivalentes a los del diseño (la spec de implementación los lista).
- El menú desplegable se cierra al navegar y con Escape; el foco vuelve al botón ☰.
- Barril: `EstructuraAdmin`.

## 4 · Rutas

- `src/app/(admin)/layout.tsx`: `<RequiereSesion><EstructuraAdmin contadores={null}>{children}</EstructuraAdmin></RequiereSesion>`.
- Una `page.tsx` por ruta de `RUTAS` con `metadata`, `RequiereRol` y `PantallaPendiente`.
- `not-found.tsx` y `error.tsx` dentro de la estructura.

## 5 · Pruebas

Secciones por rol, sección activa, estructura en 375 / 768 / 1280 / 1536 px, menú desplegable (abrir, cerrar, Escape, foco), cierre de sesión, Suscripciones bloqueada.

## 6 · Criterios de aceptación

- Cada rol ve exactamente sus secciones.
- Sin desborde horizontal en ningún tamaño.

## 7 · Backend

Nada nuevo (los contadores llegan en la SPEC 16).

## 8 · Pendientes

Ninguno.

## 9 · Implementación (21-nov-2026)

- Las secciones visibles por rol **no repiten** la columna de roles: `seccionesDe(rol)` filtra la lista única con `puedeVerRuta` de `PERMISOS_POR_ROL` (una sola tabla, cerebro §5). Las páginas usan `rolesQuePuedenVer(RUTAS.x)` en `RequiereRol`.
- Íconos Lucide: Dashboard `LayoutDashboard` · Pedidos `ClipboardList` · Pagos `Wallet` · Menú del día `CalendarDays` · Platos `Salad` · Clientes `Users` · Suscripciones `Repeat` (+ `Lock`) · Cocina `ChefHat` · Asignar entregas `Truck` · Producción `Scale` · Usuarios `UserCog` · Configuración `Settings` · Mis entregas `Bike`.
- Piezas: `lista-secciones.tsx` (columna), `usuario-menu.tsx` (avatar + nombre + rol), `boton-cerrar-sesion.tsx` (texto o solo ícono, con confirmación), `pantalla-provisional.tsx` y `metadata-seccion.ts`. Token nuevo `alturas.itemMenuAdmin = 46`.
- Menú lateral desde 1350 px (`anchoMenuLateralFijo`, `useMenuLateralFijo`). Por debajo: barra sin secciones en fila (56 px en celular, 64 px desde tablet); ☰ abre el panel bajo la barra (pantalla completa en celular, ancho del menú lateral desde tablet) (foco al primer enlace; cierra con ✕, Escape, al navegar o al cambiar de ruta; el foco vuelve a ☰).
- Suscripciones bloqueada: es un botón (no enlace) con candado que muestra el aviso breve; la ruta `/suscripciones` existe con la pantalla provisional hasta la SPEC 18.
- `[id]` de `/pedidos/[id]` y `/clientes/[id]` se valida con `esIdDeRuta` (`shared/utils/route-params.ts`); si no es válido, 404 dentro de la estructura.
- Criterios: [x] cada rol ve exactamente sus secciones (pruebas) · [x] estructura probada con ancho simulado a 375, 768, 1280 y 1536 px · [ ] revisión visual en navegador pendiente (no hubo navegador disponible en la sesión de implementación).
