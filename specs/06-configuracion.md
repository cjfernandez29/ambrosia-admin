# SPEC 06 · Configuración

> Estado: **implementada** (21-nov-2026), ampliada por la SPEC 23 (listas editables) · Depende de: 05 · Guía: `specs/00-guia-specs.md` · Diseño: "Configuración"

## 1 · Objetivo

El administrador define cuándo se puede pedir, los tiempos y franjas de entrega, las zonas de delivery con su costo, los puntos de recojo y los métodos de pago que ve la app del cliente.

## 2 · Alcance

**Entra:** recurso `configuracion` (lectura y guardado por bloque), módulo `configuracion`, `/configuracion`.
**No entra:** datos de las cuentas de pago (número de Yape/Plin/cuenta): pendiente si se administran aquí.

## 3 · Roles

Solo `administrador`.

## 4 · Bloques de la pantalla (diseño)

| Bloque            | Campos                                                                                                                            |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Pedidos           | Hora de inicio para pedir · Hora de fin para pedir · Tiempo de entrega inmediata (25–35, 35–45, 45–60 min)                        |
| Franjas horarias  | lista de franjas con interruptor (12:00–12:30, 12:30–1:00, 1:00–1:30, 1:30–2:00 activas; 2:00–2:30 inactiva)                      |
| Zonas de delivery | Zona · Costo (editable); nota "Montos de ejemplo."                                                                                |
| Puntos de recojo  | Local Ambrosía · Centro (Activo) · Punto de recojo 2 y 3 (Próximamente)                                                           |
| Métodos de pago   | Yape, Plin, Transferencia con su nota; texto "Sin efectivo y sin pasarela: todos los pagos los confirma el administrador a mano." |

## 5 · Contrato (`src/api/configuracion.contrato.ts`)

- `ConfiguracionDto = { pedidos: { horaInicio, horaFin, entregaInmediataMin: "25-35" | "35-45" | "45-60" }, franjas: FranjaDto[] (id, inicio, fin, activa), zonas: ZonaDto[] (id, nombre, costoCentimos, activa), puntosRecojo: PuntoRecojoDto[] (id, nombre, direccion, estado: "activo" | "proximamente"), metodosPago: MetodoPagoDto[] (id: yape | plin | transferencia, nombre, nota, activo) }`.
- Endpoints: `GET /admin/configuracion`; `PUT /admin/configuracion/pedidos`; `PUT /admin/configuracion/franjas`; `PUT /admin/configuracion/zonas`; `PUT /admin/configuracion/metodos-pago`.
- Reglas: hora fin > hora inicio; al menos una franja activa; costo 0–5000 céntimos por zona; al menos un método de pago activo.

## 6 · Servidor mock

`db.configuracion` con la semilla del diseño (con `// TODO:` de la BD), `handlers/configuracion.ts` con `exigirRol(["administrador"])`.

## 7 · Dominio, aplicación, infraestructura

Entidad `Configuracion` y esquemas por bloque; casos `obtenerConfiguracion`, `guardarHorarioPedidos`, `guardarFranjas`, `guardarZonas`, `guardarMetodosPago`; adaptador mock con `// TODO:` por endpoint.

## 8 · Componentes y rutas

- `/configuracion`: grilla de tarjetas (diseño `cfgg`): 2 columnas en escritorio y 2xl, 1 columna en ≤ 860 px de contenedor.
- Cada bloque se guarda por separado con su botón y aviso breve.

## 9 · Pruebas

Reglas de validación, handler (403 a cocinero/repartidor), formulario por bloque, responsive.

## 10 · Criterios de aceptación

- Cambiar una franja o una zona se ve al recargar.
- Cocinero y repartidor no llegan a la pantalla.

## 11 · Backend

`BACKEND.md` §4 Configuración. Este recurso alimenta el `GET /config/entrega` y `GET /pagos/datos` que ya usa la web del cliente.

## 12 · Pendientes

- **P3** del cerebro (horario 11:00, entrega inmediata, franja 2:00–2:30).
- **P4** del cerebro (zonas y montos reales).
- Dirección real del local (`[DIRECCIÓN DEL LOCAL]` en el diseño).
