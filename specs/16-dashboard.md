# SPEC 16 · Dashboard

> Estado: **implementada** (21-nov-2026) · Depende de: 10, 11 · Guía: `specs/00-guia-specs.md` · Diseño: "Dashboard"

## 1 · Objetivo

El administrador ve de un vistazo cómo va el día: pedidos, ventas confirmadas, pagos por revisar, pedidos por estado y por franja, y platos más pedidos. Además, el menú muestra las insignias con los contadores.

## 2 · Alcance

**Entra:** resumen del día, contadores del menú, módulo `dashboard`, `/dashboard`, conexión de la ranura `contadores` de `EstructuraAdmin`.

## 3 · Roles

Dashboard: `administrador`. Contadores: cada rol recibe solo los suyos (cocinero: por preparar).

## 4 · Pantalla (diseño)

- Encabezado con la fecha larga de Lima ("Sábado 31 de octubre").
- Indicadores: Pedidos de hoy (sub: "N entregados") · Ventas de hoy ("Suma de los pagos ya confirmados") · Pagos por confirmar (enlace "Revisar pagos").
- "Pedidos por estado": 7 bloques del mismo ancho con su color (pago por confirmar … entregado); cada uno lleva a `/pedidos?estado=…`.
- "Pedidos por horario de entrega": barras por franja (Inmediata + franjas).
- "Platos más pedidos": barras horizontales con cantidad, **máximo 4** (si hay menos, solo los que haya). "Pedidos por horario de entrega" y "Platos más pedidos" tienen la misma altura.
- Celular: indicadores en 2 columnas (`kc`), bloques de estado en 2 (`pipeg`), gráficos a todo el ancho (`dash2`). Tablet: bloques de estado en 4 columnas (2 filas). Escritorio y 2xl: los 7 en una fila.

## 5 · Contrato (`src/api/dashboard.contrato.ts`)

- `ResumenDiaDto = { dia, pedidos, entregados, ventasCentimos, pagosPorConfirmar, porEstado: { estado, cantidad }[], porFranja: { franja, cantidad }[], platosMasPedidos: { plato, cantidad }[] }`.
- `ContadoresDto = { pagosPorConfirmar?, porPreparar?, listosParaEntregar? }` (solo las claves que el rol puede ver).
- Endpoints: `GET /admin/dashboard?dia=`, `GET /admin/contadores` (sondeo 15 s).
- Ventas = suma de pedidos con `pago.estado = confirmado` (las calcula el servidor). `porEstado` va por etapa (`CEREBRO.md` §12.1).

## 6 · Componentes

Gráficos hechos con MUI (`Box` con alturas proporcionales y texto accesible: cada barra tiene su cifra visible y `aria-label`), sin librerías de gráficos nuevas.

## 7 · Pruebas

Cálculos del resumen en el mock, contadores por rol, enlaces a pedidos filtrados, gráficos accesibles, responsive.

## 8 · Criterios de aceptación

- Confirmar un pago actualiza Ventas e insignias en ≤ 15 s.

## 9 · Backend

`BACKEND.md` §13 Dashboard y contadores.

## 10 · Pendientes

- El diseño calcula un "promedio de kcal" que no muestra: no se implementa salvo que el dueño lo pida.
