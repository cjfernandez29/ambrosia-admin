# Contrato con el backend (`ambrosia-admin/src/api`)

Aquí vive **todo lo que viaja entre el admin y el backend**: DTO con su esquema Zod, errores y la lista de endpoints. Solo importa `zod`. El servidor mock (`src/mock-server/`) y los futuros adaptadores `http/` cumplen este contrato; el detalle de reglas y permisos está en [`BACKEND.md`](BACKEND.md).

## Convenciones

- JSON en español `camelCase`; fechas ISO 8601 con zona; días `YYYY-MM-DD` en `America/Lima`; dinero en **céntimos** (PEN); kcal y gramos enteros; IDs `^[a-z0-9-]{1,64}$`.
- Prefijo de rutas: `/admin` (`PREFIJO_ADMIN`).
- Error: `{ estado, codigo, mensaje, campos? }` (`ErrorApi`). Códigos en `error-api.ts` (`NO_AUTENTICADO` 401, `SIN_PERMISO` 403, `NO_ENCONTRADO` 404, `CONFLICTO` 409, `TRANSICION_INVALIDA` 409, `VALIDACION` 422, `REGLA_NEGOCIO` 422, `DEMASIADOS_INTENTOS` 429…).
- Paginación: `?pagina=&tamano=` → `{ items, total, pagina, tamano }` (`tamano` máximo 50).
- Orden de las revisiones: sesión (401) → rol (403) → validación (422) → reglas (404 / 409 / 422).

## Contratos

| Archivo                     | Recurso                        | Sección de `BACKEND.md` |
| --------------------------- | ------------------------------ | ----------------------- |
| `comun.contrato.ts`         | tipos comunes, paginación      | §1                      |
| `sesion.contrato.ts`        | sesión del equipo              | §3                      |
| `usuarios.contrato.ts`      | usuarios y roles               | §2                      |
| `configuracion.contrato.ts` | configuración                  | §4                      |
| `platos.contrato.ts`        | platos y calorías              | §5                      |
| `menu-del-dia.contrato.ts`  | menú del día                   | §6                      |
| `clientes.contrato.ts`      | clientes (solo lectura)        | §7                      |
| `pedidos-admin.contrato.ts` | pedidos y etapas               | §8                      |
| `pagos-admin.contrato.ts`   | pagos por confirmar            | §9                      |
| `cocina.contrato.ts`        | cocina y etiqueta              | §10                     |
| `produccion.contrato.ts`    | producción del día             | §11                     |
| `entregas.contrato.ts`      | asignar entregas y repartidor  | §12 · §15               |
| `dashboard.contrato.ts`     | dashboard y contadores         | §13                     |
| `cuenta.contrato.ts`        | cambio de la propia contraseña | §14                     |
| `endpoints.ts`              | método y ruta de cada endpoint | todas                   |

## Cómo se usa

```ts
import { esquemaPedidoAdminDto, ENDPOINTS } from "@/api";
```

- Los módulos solo importan `@/api` desde `infraestructura/` (mapeadores y adaptadores).
- Un mapeador siempre valida la respuesta con el esquema del DTO y la convierte en la entidad del dominio.
- Cuando el backend cambie un campo, se cambia aquí primero y las pruebas de contrato del servidor mock y de los mapeadores muestran qué más hay que ajustar.
