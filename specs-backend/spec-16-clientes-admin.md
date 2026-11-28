# SPEC 16 · Clientes en el admin

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01, 02, 03, 05, 09, 10, 13 · Cerebro: §3.3 (módulo `clientes`), §5 (roles), §6 (errores), §7.1 (Ley N.° 29733), §8 (rendimiento)

## 1 · Objetivo

Dar al administrador (nutricionista) una vista **de solo lectura** de los clientes que crea la web del cliente:

- Lista paginada con edad, IMC, objetivo, último pedido y control de hoy.
- Ficha con sexo, talla, peso, comidas por día, alergias y "no me gusta".
- Historial de pedidos y comentarios del cliente, paginados.

Cada lectura de ficha queda auditada, porque son datos de salud (Ley N.° 29733).

Al terminar, la pantalla `/clientes` y `/clientes/{id}` del admin pueden pasar del mock al backend sin tocar su dominio, salvo los campos que esta spec vuelve anulables (§10).

## 2 · Alcance

**Entra**
- `GET /admin/clientes`
- `GET /admin/clientes/{id}`
- `GET /admin/clientes/{id}/pedidos`
- `GET /admin/clientes/{id}/comentarios`
- Casos de uso de lectura en el módulo `clientes` (parte "admin").
- Uso de `ConsultaNutricion.resumenClientes` de `nutricion` (lectura por lote, definido en la SPEC 10; aquí se fija su SQL).
- Puerto público `ConsultaPedidosDeCliente` en `pedidos` (lectura por lote y paginada).
- Evento de seguridad `FICHA_CLIENTE_CONSULTADA` en cada lectura de ficha.
- Cambio del contrato `ambrosia-admin/src/api/clientes.contrato.ts` (campos anulables y rangos ampliados), que se aplica en la SPEC 20.

**No entra**
- Escribir datos del cliente desde el admin. El admin no edita perfil, plan ni control.
- Comentarios escritos por el administrador: los comentarios son las notas que el cliente dejó en sus pedidos (decisión del dueño, P7 cerrado).
- Suscripciones (fuera de alcance del producto).
- Exportar o descargar fichas.
- Supresión o anonimización de clientes (la hace el propio cliente con `DELETE /me`, SPEC 09 §5.1; aquí solo se excluyen los anonimizados).

## 3 · Modelo de datos

No hay tablas nuevas ni migraciones. Usa las tablas de la SPEC 03:

| Tabla | Columnas que lee | Dueño |
|---|---|---|
| `clientes` | `id`, `nombre`, `nombre_clave`, `creado_en`, `anio_nacimiento`, `sexo`, `alergias`, `no_me_gusta`, `anonimizado_en` | `clientes` |
| `registros_nutricionales` | `cliente_id`, `creado_en`, `imc`, `peso_kg`, `altura_cm`, `comidas_por_dia` | `nutricion` (por su puerto) |
| `planes_caloricos` | `cliente_id`, `objetivo_tipo` | `nutricion` (por su puerto) |
| `controles_diarios` | `cliente_id`, `fecha`, `almuerzo_hoy_kcal` | `nutricion` (por su puerto) |
| `pedidos` | `cliente_id`, `dia`, `codigo`, `plato_nombre`, `total_centimos`, `nota`, `creado_en` | `pedidos` (por su puerto) |
| `eventos_seguridad` | inserta `FICHA_CLIENTE_CONSULTADA` | `auditoria` (por `RegistroSeguridad`) |

Índices de la SPEC 03 §6 que usa:

| Índice | Consulta |
|---|---|
| `clientes (creado_en DESC)` | Página de clientes ordenada por registro |
| `clientes (nombre_clave)` | No sirve para `LIKE '%q%'`. Con la semilla de volumen (5 000 clientes) el `Seq Scan` filtrado tarda < 10 ms y se acepta (SPEC 18). Con más de 10 000 clientes se migra a `pg_trgm` |
| `registros_nutricionales (cliente_id, creado_en DESC)` | Último registro por cliente (`LATERAL ... LIMIT 1`) |
| `planes_caloricos` PK `cliente_id` | Objetivo |
| `controles_diarios (cliente_id, fecha)` único | Control de hoy |
| `pedidos (cliente_id, dia DESC)` | Último pedido, historial y comentarios |

## 4 · Dominio

El dominio es pequeño porque todo es lectura. Vive en `modules/clientes/domain/admin/`.

### 4.1 Objetos de valor y funciones puras

| Archivo | Contenido |
|---|---|
| `edad.ts` | `calcularEdad(anioNacimiento: number, anioLima: number): number` = `anioLima - anioNacimiento`. Solo se guarda el año, así que la edad puede adelantarse hasta un año antes del cumpleaños. Se acepta y se documenta |
| `sexo-admin.ts` | `aSexoAdmin(sexo: "hombre" \| "mujer"): "masculino" \| "femenino"` (`hombre → masculino`, `mujer → femenino`) |
| `objetivo-admin.ts` | `aObjetivoAdmin(tipo: string \| null): "bajar_peso" \| "mantener_peso" \| "subir_peso" \| null`: `bajar → bajar_peso`, `ganar → subir_peso`, `null → null`, cualquier otro valor (por ejemplo un futuro `mantener`) → `mantener_peso` |
| `patron-busqueda.ts` | `patronBusqueda(q: string \| undefined): string \| null`. Aplica `normalizarClave` (SPEC 02). Si queda vacío devuelve `null`. Si no, escapa `!`, `%` y `_` con `!` y devuelve `%<texto>%` para `LIKE ... ESCAPE '!'` |

### 4.2 Reglas

| Regla | Detalle |
|---|---|
| R1 · Quién aparece | Solo clientes con **perfil completo** (`anio_nacimiento IS NOT NULL AND sexo IS NOT NULL`) y **no anonimizados** (`anonimizado_en IS NULL`). Una cuenta recién creada con Google, sin datos iniciales, todavía no es un cliente para el nutricionista: no tiene edad ni sexo. La ficha, el historial y los comentarios de un cliente que no aparece responden 404 |
| R2 · Sin plan | Un cliente con perfil completo pero sin registro nutricional sí aparece. `imc`, `objetivo`, `tallaCm`, `pesoKg` y `comidasPorDia` van en `null` (cambio de contrato, §10). No se inventa `mantener_peso`, porque sería un dato falso de salud |
| R3 · Datos nutricionales | Salen del **último** registro nutricional del cliente (`creado_en` más reciente): `imc` (1 decimal, ya guardado así en `registros_nutricionales.imc`), `altura_cm` → `tallaCm`, `peso_kg` → `pesoKg`, `comidas_por_dia` → `comidasPorDia` |
| R4 · Objetivo | `planes_caloricos.objetivo_tipo` mapeado con `aObjetivoAdmin` |
| R5 · Control de hoy | Fila de `controles_diarios` con `fecha = reloj.hoyLima()`. Si existe: `{ hecho: true, almuerzoKcal: almuerzo_hoy_kcal }`. Si no: `{ hecho: false, almuerzoKcal: null }` |
| R6 · Último pedido | `creado_en` del pedido con el `dia` más reciente del cliente (cualquier estado de pago), en ISO 8601. `null` si nunca pidió |
| R7 · Historial | Todos los pedidos del cliente, del `dia` más reciente al más antiguo. `fecha = creado_en`, `plato = plato_nombre`, `codigo`, `totalCentimos`. Incluye los de pago rechazado: el historial muestra lo que el cliente pidió |
| R8 · Comentarios | Las notas de sus pedidos: `nota IS NOT NULL AND btrim(nota) <> ''`, del `dia` más reciente al más antiguo. `fecha = creado_en`, `texto = nota` (≤ 200 en el contrato del cliente, ≤ 300 en la tabla; el contrato admin admite 500) |
| R9 · Orden estable | La lista ordena por `creado_en DESC, id DESC`, para que dos clientes creados en el mismo milisegundo no salten de página |
| R10 · Teléfono | La ficha **no** incluye el teléfono. El contrato no lo pide y el nutricionista no lo necesita (minimización, Ley N.° 29733). El administrador ve el teléfono en el detalle del pedido (SPEC 15) |

### 4.3 Errores

| Clase | `codigo` | HTTP | Mensaje |
|---|---|---|---|
| `ErrorNoEncontrado` | `NO_ENCONTRADO` | 404 | "El cliente no existe." (texto del mock del admin) |
| `ErrorValidacion` | `VALIDACION` | 422 | Por campo, de `mensajes.es.ts` |

### 4.4 Eventos

No publica eventos de dominio. Registra un evento de **seguridad** (no del outbox):

```ts
{
  tipo: "FICHA_CLIENTE_CONSULTADA",
  usuarioId: "<id del cliente>",
  actorId: "<id del administrador>",
  ip: "<ip de la petición>",
  agente: "<user-agent, máximo 300>",
  datos: { recurso: "ficha" }
}
```

## 5 · Casos de uso

Todos en `modules/clientes/application/use-cases/admin/`. Reciben `actor: Actor` y el rol ya lo filtró `GuardRoles`; aun así cada caso de uso exige `actor.rol === "administrador"` y lanza `ErrorSinPermiso` si no (defensa en profundidad).

| Caso de uso | Entrada | Pasos | Errores |
|---|---|---|---|
| `ListarClientesAdminUseCase` | `{ actor, pagina, tamano, q? }` | 1. `patron = patronBusqueda(q)`. 2. En paralelo (`Promise.all`): `repositorio.pagina({ patron, pagina, tamano })` y `repositorio.contar({ patron })`. 3. Si la página está vacía, devuelve `{ items: [], total, pagina, tamano }`. 4. `ids = items.map(id)`, `hoy = reloj.hoyLima()`. 5. En paralelo: `consultaNutricion.resumenClientes(ids, hoy)` y `consultaPedidos.ultimoPedidoPorCliente(ids)`. 6. Arma cada `ClienteResumen` con §4 (`edad` con `reloj.anioLima()`) | 403, 422 |
| `ObtenerFichaClienteUseCase` | `{ actor, clienteId, ip, agente }` | 1. Si `clienteId` no es UUID → `ErrorNoEncontrado` (evita el error de conversión de Postgres). 2. En paralelo: `repositorio.ficha(clienteId)`, `consultaNutricion.resumenClientes([clienteId], hoy)` y `consultaPedidos.ultimoPedidoPorCliente([clienteId])`. 3. Si la ficha es `null` → `ErrorNoEncontrado`. 4. `await registroSeguridad.registrar(FICHA_CLIENTE_CONSULTADA)`. Si falla, la petición falla con 500 y no devuelve datos (falla cerrada: no hay lectura de salud sin rastro). 5. Arma `ClienteFicha` | 403, 404, 422 |
| `ListarHistorialClienteUseCase` | `{ actor, clienteId, pagina, tamano }` | 1. UUID inválido → 404. 2. En paralelo: `repositorio.existeVisible(clienteId)`, `consultaPedidos.historial(clienteId, { pagina, tamano })` y `consultaPedidos.contarHistorial(clienteId)`. 3. Si no existe → 404 (se descartan las otras lecturas). 4. Devuelve la página | 403, 404, 422 |
| `ListarComentariosClienteUseCase` | `{ actor, clienteId, pagina, tamano }` | Igual que el historial, con `consultaPedidos.notas` y `consultaPedidos.contarNotas` | 403, 404, 422 |

Notas:
- Las lecturas no van en transacción: son independientes y una ficha ligeramente desfasada entre tablas no rompe nada.
- El historial y los comentarios no registran `FICHA_CLIENTE_CONSULTADA`: la pantalla siempre abre la ficha primero y ya quedó registrada.

### 5.1 Puertos que usa

**Propio** (`modules/clientes/application/ports/repositorio-clientes-admin.port.ts`, símbolo `REPOSITORIO_CLIENTES_ADMIN`):

```ts
export interface FilaClienteAdmin {
  id: string;
  nombre: string;
  creadoEn: Date;
  anioNacimiento: number;
}

export interface FichaClienteAdmin extends FilaClienteAdmin {
  sexo: "hombre" | "mujer";
  alergias: string[];
  noMeGusta: string[];
}

export interface RepositorioClientesAdmin {
  pagina(consulta: { patron: string | null; pagina: number; tamano: number }): Promise<FilaClienteAdmin[]>;
  contar(consulta: { patron: string | null }): Promise<number>;
  ficha(clienteId: string): Promise<FichaClienteAdmin | null>;
  existeVisible(clienteId: string): Promise<boolean>;
}
```

**Público de `nutricion`** (`modules/nutricion/application/public/consulta-nutricion.ts`, símbolo `CONSULTA_NUTRICION`, SPEC 10 §5.1 y SPEC 02 §5.1). Esta spec usa solo `resumenClientes`:

```ts
export interface ResumenNutricional {
  clienteId: string;
  imc: number | null;
  pesoKg: number | null;
  alturaCm: number | null;
  comidasPorDia: number | null;
  objetivoTipo: "bajar" | "ganar" | null;
  almuerzoHoyKcal: number | null;
  controlHoyHecho: boolean;
}

export interface ConsultaNutricion {
  resumenClientes(clienteIds: string[], dia: string): Promise<Map<string, ResumenNutricional>>;
}
```

**Público de `pedidos`** (`modules/pedidos/application/public/consulta-pedidos-de-cliente.ts`, símbolo `CONSULTA_PEDIDOS_DE_CLIENTE`, SPEC 02 §5.1). Lo agrega esta spec al módulo `pedidos`:

```ts
export interface PedidoHistorialLectura {
  codigo: string;
  platoNombre: string;
  creadoEn: Date;
  totalCentimos: number;
}

export interface NotaDePedidoLectura {
  texto: string;
  creadoEn: Date;
}

export interface ConsultaPedidosDeCliente {
  ultimoPedidoPorCliente(clienteIds: string[]): Promise<Map<string, Date>>;
  historial(clienteId: string, pagina: ConsultaPagina): Promise<PedidoHistorialLectura[]>;
  contarHistorial(clienteId: string): Promise<number>;
  notas(clienteId: string, pagina: ConsultaPagina): Promise<NotaDePedidoLectura[]>;
  contarNotas(clienteId: string): Promise<number>;
}
```

Compartidos (SPEC 02): `RELOJ`, `REGISTRO_SEGURIDAD`.

## 6 · Endpoints

Controlador `modules/clientes/infrastructure/http/clientes-admin.controller.ts`, `@Controller("admin/clientes")`, `@Roles("administrador")`. Todas las respuestas llevan `Cache-Control: no-store` (datos de salud: ni el navegador ni un proxy los guardan).

| Método | Ruta | Roles | Entrada | Salida |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/clientes` | administrador | `?pagina=&tamano=&q=` | `200 Pagina<ClienteResumenDto>` |
| `GET` | `/api/v1/admin/clientes/{id}` | administrador | `id` | `200 ClienteFichaDto` |
| `GET` | `/api/v1/admin/clientes/{id}/pedidos` | administrador | `id`, `?pagina=&tamano=` | `200 Pagina<PedidoHistorialDto>` |
| `GET` | `/api/v1/admin/clientes/{id}/comentarios` | administrador | `id`, `?pagina=&tamano=` | `200 Pagina<ComentarioClienteDto>` |

### 6.1 DTO de entrada (class-validator)

```ts
export class ConsultaClientesAdminDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  pagina: number = 1;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  tamano: number = 10;

  @IsOptional() @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString() @MaxLength(80)
  q?: string;
}

export class ConsultaPaginaDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  pagina: number = 1;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  tamano: number = 10;
}

export class IdClienteParam {
  @Matches(/^[a-z0-9-]{1,64}$/)
  id!: string;
}
```

- `id` que no cumple `^[a-z0-9-]{1,64}$` → 422 `VALIDACION` (igual que el mock).
- `id` que cumple el patrón pero no es UUID → 404 `NO_ENCONTRADO` (lo decide el caso de uso; nunca llega a Postgres).
- La ficha usa `tamano = 5` desde la web (`TAMANO_PAGINA_FICHA`), pero el backend acepta 1–50.

### 6.2 DTO de salida (contrato admin actualizado, §10)

```ts
ControlHoyDto = {
  hecho: boolean;
  almuerzoKcal: number | null;
}

ClienteResumenDto = {
  id: string;
  nombre: string;
  registradoEn: string;
  edad: number;
  imc: number | null;
  objetivo: "bajar_peso" | "mantener_peso" | "subir_peso" | null;
  ultimoPedidoEn: string | null;
  controlHoy: ControlHoyDto;
}

ClienteFichaDto = ClienteResumenDto & {
  sexo: "femenino" | "masculino";
  tallaCm: number | null;
  pesoKg: number | null;
  comidasPorDia: number | null;
  alergias: string[];
  noMeGusta: string[];
}

PedidoHistorialDto = {
  codigo: string;
  plato: string;
  fecha: string;
  totalCentimos: number;
}

ComentarioClienteDto = {
  fecha: string;
  texto: string;
}

Pagina<T> = { items: T[]; total: number; pagina: number; tamano: number }
```

| Campo | Tipo y límites | Origen |
|---|---|---|
| `id` | UUID v7, cumple `^[a-z0-9-]{1,64}$` | `clientes.id` |
| `nombre` | 1–120 caracteres | `clientes.nombre` |
| `registradoEn` | ISO 8601 con zona (`Z`) | `clientes.creado_en` |
| `edad` | entero 10–120 | `reloj.anioLima() - anio_nacimiento` |
| `imc` | número con 1 decimal, 0–20000, o `null` | último `registros_nutricionales.imc` (`Decimal(7,1)`, SPEC 10) |
| `objetivo` | enum o `null` | `planes_caloricos.objetivo_tipo` mapeado |
| `ultimoPedidoEn` | ISO 8601 o `null` | R6 |
| `controlHoy.almuerzoKcal` | entero 0–10 000 o `null` | `controles_diarios.almuerzo_hoy_kcal` |
| `sexo` | `masculino` \| `femenino` | `clientes.sexo` mapeado |
| `tallaCm` | entero 10–300 o `null` | último `registros_nutricionales.altura_cm` |
| `pesoKg` | entero 10–200 o `null` | último `registros_nutricionales.peso_kg` |
| `comidasPorDia` | entero 1–8 o `null` | último `registros_nutricionales.comidas_por_dia` |
| `alergias`, `noMeGusta` | hasta 20 textos de 2–40 caracteres, tal como los guardó el cliente | `clientes.alergias`, `clientes.no_me_gusta` |
| `codigo` | `^AM-\d{4,}$` | `pedidos.codigo` |
| `plato` | 1–80 | `pedidos.plato_nombre` |
| `fecha` | ISO 8601 | `pedidos.creado_en` |
| `totalCentimos` | entero ≥ 0 | `pedidos.total_centimos` |
| `texto` | 1–300 | `pedidos.nota` |

Presentador: `modules/clientes/infrastructure/http/clientes-admin.presenter.ts`. `imc` sale de `Decimal` con `Number(valor.toFixed(1))`. Fechas con `toISOString()`.

### 6.3 Ejemplo (semilla demo, Carlos, reloj fijo `2026-11-27T15:00:00Z`)

```json
{
  "id": "0192f0a4-7c1e-7d3a-9a51-6f2b8c1d0e01",
  "nombre": "Carlos Ramírez",
  "registradoEn": "2026-11-01T14:00:00.000Z",
  "edad": 53,
  "imc": 26.2,
  "objetivo": "bajar_peso",
  "ultimoPedidoEn": "2026-11-27T14:05:00.000Z",
  "controlHoy": { "hecho": true, "almuerzoKcal": 967 },
  "sexo": "masculino",
  "tallaCm": 180,
  "pesoKg": 85,
  "comidasPorDia": 3,
  "alergias": ["Lechuga"],
  "noMeGusta": ["Cebolla"]
}
```

`id`, `registradoEn` y `ultimoPedidoEn` dependen de la semilla; los demás valores son fijos.

### 6.4 Errores por endpoint

| Endpoint | 401 | 403 | 422 | 404 |
|---|---|---|---|---|
| `GET /admin/clientes` | `NO_AUTENTICADO` / `TOKEN_VENCIDO` | `SIN_PERMISO` (cocinero, repartidor, cliente) | `VALIDACION`: `pagina` < 1, `tamano` fuera de 1–50, `q` > 80, campos desconocidos | — |
| `GET /admin/clientes/{id}` | igual | igual | `VALIDACION` en `id` | `NO_ENCONTRADO`: no existe, no es UUID, perfil incompleto o anonimizado |
| `GET /admin/clientes/{id}/pedidos` | igual | igual | `VALIDACION` en `id`, `pagina`, `tamano` | igual |
| `GET /admin/clientes/{id}/comentarios` | igual | igual | igual | igual |

Una página más allá del total responde `200` con `items: []` y el `total` real.

## 7 · Infraestructura

### 7.1 `PrismaRepositorioClientesAdmin` (`modules/clientes/infrastructure/persistence/prisma-clientes-admin.repository.ts`)

Todas las lecturas de esta sección pasan por un mapeador explícito (`clientes/infrastructure/mappers/cliente-admin.mapper.ts`, y el de cada puerto en su módulo) de la fila Prisma o `$queryRaw` al tipo de dominio. Ningún repositorio devuelve la fila tal cual.

`pagina` y `contar` usan `$queryRaw` porque Prisma no escapa `%` ni `_` en `contains`. El filtro se arma con `Prisma.sql` / `Prisma.empty` para que Postgres no reciba un `($1 IS NULL OR ...)` que empeora el plan genérico de las sentencias preparadas.

```ts
const VISIBLE = Prisma.sql`c.anio_nacimiento IS NOT NULL AND c.sexo IS NOT NULL AND c.anonimizado_en IS NULL`;

function filtroNombre(patron: string | null): Prisma.Sql {
  return patron === null ? Prisma.empty : Prisma.sql`AND c.nombre_clave LIKE ${patron} ESCAPE '!'`;
}

async pagina({ patron, pagina, tamano }) {
  const filas = await this.prisma.$queryRaw<
    { id: string; nombre: string; creado_en: Date; anio_nacimiento: number }[]
  >`
    SELECT c.id, c.nombre, c.creado_en, c.anio_nacimiento
    FROM clientes c
    WHERE ${VISIBLE} ${filtroNombre(patron)}
    ORDER BY c.creado_en DESC, c.id DESC
    LIMIT ${tamano} OFFSET ${(pagina - 1) * tamano}
  `;
  return filas.map((f) => ({ id: f.id, nombre: f.nombre, creadoEn: f.creado_en, anioNacimiento: f.anio_nacimiento }));
}

async contar({ patron }) {
  const [fila] = await this.prisma.$queryRaw<{ total: number }[]>`
    SELECT count(*)::int AS total
    FROM clientes c
    WHERE ${VISIBLE} ${filtroNombre(patron)}
  `;
  return fila?.total ?? 0;
}
```

`ficha` y `existeVisible` usan el cliente Prisma con `select` exacto:

```ts
async ficha(clienteId: string) {
  const fila = await this.prisma.cliente.findFirst({
    where: { id: clienteId, anioNacimiento: { not: null }, sexo: { not: null }, anonimizadoEn: null },
    select: { id: true, nombre: true, creadoEn: true, anioNacimiento: true, sexo: true, alergias: true, noMeGusta: true },
  });
  return fila === null
    ? null
    : { ...fila, anioNacimiento: fila.anioNacimiento!, sexo: fila.sexo! };
}

async existeVisible(clienteId: string) {
  const fila = await this.prisma.cliente.findFirst({
    where: { id: clienteId, anioNacimiento: { not: null }, sexo: { not: null }, anonimizadoEn: null },
    select: { id: true },
  });
  return fila !== null;
}
```

En `ficha`, el `!` es seguro porque el `where` ya excluye los nulos; el mapeador lo expresa con una guarda (`if (fila.anioNacimiento === null) return null`) para no usar aserciones no nulas si el lint las prohíbe.

### 7.2 `PrismaConsultaNutricion.resumenClientes` (`modules/nutricion/infrastructure/persistence/prisma-consulta-nutricion.ts`)

Se implementa en el módulo `nutricion` (SPEC 10 §7.1); aquí se fija el SQL. Una sola consulta por lote para los N clientes de la página (sin N+1):

```ts
async resumenClientes(clienteIds: string[], dia: string) {
  if (clienteIds.length === 0) return new Map();
  const filas = await this.prisma.$queryRaw<
    {
      cliente_id: string;
      imc: Prisma.Decimal | null;
      peso_kg: number | null;
      altura_cm: number | null;
      comidas_por_dia: number | null;
      objetivo_tipo: string | null;
      almuerzo_hoy_kcal: number | null;
      control_hecho: boolean;
    }[]
  >`
    SELECT c.id AS cliente_id,
           r.imc, r.peso_kg, r.altura_cm, r.comidas_por_dia,
           p.objetivo_tipo,
           cd.almuerzo_hoy_kcal,
           (cd.cliente_id IS NOT NULL) AS control_hecho
    FROM unnest(${clienteIds}::uuid[]) AS c(id)
    LEFT JOIN LATERAL (
      SELECT rn.imc, rn.peso_kg, rn.altura_cm, rn.comidas_por_dia
      FROM registros_nutricionales rn
      WHERE rn.cliente_id = c.id
      ORDER BY rn.creado_en DESC
      LIMIT 1
    ) r ON true
    LEFT JOIN planes_caloricos p ON p.cliente_id = c.id
    LEFT JOIN controles_diarios cd ON cd.cliente_id = c.id AND cd.fecha = ${dia}::date
  `;
  return new Map(filas.map((f) => [f.cliente_id, aResumen(f)]));
}
```

Plan esperado con la semilla de volumen: `Function Scan on unnest` + `Index Scan using registros_nutricionales_cliente_id_creado_en_idx` (LIMIT 1 por cliente) + `Index Scan using planes_caloricos_pkey` + `Index Scan using controles_diarios_cliente_id_fecha_key`. < 5 ms para 50 ids.

### 7.3 `PrismaConsultaPedidosDeCliente` (`modules/pedidos/infrastructure/persistence/prisma-consulta-pedidos-de-cliente.ts`)

```ts
async ultimoPedidoPorCliente(clienteIds: string[]) {
  if (clienteIds.length === 0) return new Map();
  const filas = await this.prisma.$queryRaw<{ cliente_id: string; creado_en: Date }[]>`
    SELECT c.id AS cliente_id, u.creado_en
    FROM unnest(${clienteIds}::uuid[]) AS c(id)
    JOIN LATERAL (
      SELECT p.creado_en
      FROM pedidos p
      WHERE p.cliente_id = c.id
      ORDER BY p.dia DESC
      LIMIT 1
    ) u ON true
  `;
  return new Map(filas.map((f) => [f.cliente_id, f.creado_en]));
}

historial(clienteId: string, { pagina, tamano }: ConsultaPagina) {
  return this.prisma.pedido.findMany({
    where: { clienteId },
    orderBy: { dia: "desc" },
    skip: (pagina - 1) * tamano,
    take: tamano,
    select: { codigo: true, platoNombre: true, creadoEn: true, totalCentimos: true },
  });
}

contarHistorial(clienteId: string) {
  return this.prisma.pedido.count({ where: { clienteId } });
}

async notas(clienteId: string, { pagina, tamano }: ConsultaPagina) {
  const filas = await this.prisma.pedido.findMany({
    where: { clienteId, nota: { not: null }, NOT: { nota: "" } },
    orderBy: { dia: "desc" },
    skip: (pagina - 1) * tamano,
    take: tamano,
    select: { nota: true, creadoEn: true },
  });
  return filas.map((f) => ({ texto: f.nota ?? "", creadoEn: f.creadoEn }));
}

contarNotas(clienteId: string) {
  return this.prisma.pedido.count({ where: { clienteId, nota: { not: null }, NOT: { nota: "" } } });
}
```

- `ORDER BY dia DESC` usa `pedidos (cliente_id, dia DESC)`. Como hay un pedido por cliente y día (`@@unique([clienteId, dia])`), el orden es estable.
- La SPEC 13 guarda la nota recortada y `null` si queda vacía; el filtro `NOT ''` es la red de seguridad para datos viejos.

### 7.4 Módulo Nest

`modules/clientes/infrastructure/clientes.module.ts` (se amplía, ya existe desde la SPEC 05/09):

- Importa `NutricionLecturaModule` (no `NutricionModule`, para no crear el ciclo de la SPEC 10 §7.6) y `PedidosLecturaModule` (no `PedidosModule`, que importa `ClientesModule` por `CONSULTA_CLIENTES`, SPEC 13 §7.5). Exportan sus símbolos públicos `CONSULTA_NUTRICION` y `CONSULTA_PEDIDOS_DE_CLIENTE`.
- Proveedores: `{ provide: REPOSITORIO_CLIENTES_ADMIN, useClass: PrismaRepositorioClientesAdmin }` y los cuatro casos de uso con `useFactory` e `inject: [REPOSITORIO_CLIENTES_ADMIN, CONSULTA_NUTRICION, CONSULTA_PEDIDOS_DE_CLIENTE, RELOJ, REGISTRO_SEGURIDAD]` según cada uno.
- Controlador: `ClientesAdminController`.

`PedidosLecturaModule` (`pedidos/infrastructure/pedidos-lectura.module.ts`, obligatorio) registra y exporta solo `CONSULTA_PEDIDOS_DE_CLIENTE` con `PrismaConsultaPedidosDeCliente` (§7.3) y no importa ningún módulo. No se usa `forwardRef`.

### 7.5 Caché

Ninguna. Son datos de salud por cliente que cambian a diario (control de hoy, pedidos) y la pantalla se abre pocas veces. La guía pide no cachear datos que cambian en cada petición (#10, "cuándo no aplica").

### 7.6 Cola

Ninguna. El evento de seguridad se inserta en línea: es un `INSERT` de < 1 ms y debe existir antes de devolver datos.

## 8 · Rendimiento

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 05 | Paginación | Lista `tamano` ≤ 50 (la web pide 10); historial y comentarios ≤ 50 (la web pide 5) | e2e: `tamano=51` → 422; `items.length ≤ tamano` |
| 08 | Sin N+1 | 4 consultas fijas en la lista (página, conteo, nutrición por lote, último pedido por lote), sin importar `tamano` | e2e con el contador de la SPEC 18: `X-Consultas-Bd` igual para `tamano=1` y `tamano=50`, y ≤ 4 |
| 16 | Paralelo | Página + conteo en paralelo; luego nutrición + pedidos en paralelo. Ficha: 3 lecturas en paralelo | Traza OTel: los tramos Prisma de cada etapa se solapan |
| 17 | Índices | Tabla §3 | `EXPLAIN (ANALYZE, BUFFERS)` en la SPEC 18 con 5 000 clientes y 100 000 pedidos: < 50 ms |
| 24 | Columnas | `select` y `SELECT` con solo las columnas del DTO. Nunca `telefono_cifrado`, `correo` ni `google_sub` | Revisión del repositorio y prueba que verifica que la respuesta no tiene claves extra |

## 9 · Seguridad

- **Rol**: solo `administrador`. Cocinero, repartidor y cliente → 403 `SIN_PERMISO`.
- **Anti-IDOR**: no aplica la propiedad (el administrador ve a todos), pero un cliente oculto (perfil incompleto o anonimizado) responde 404 igual que uno inexistente.
- **Validación**: DTO con `whitelist` y `forbidNonWhitelisted`. `q` se normaliza y se escapa; nunca se concatena.
- **PII y salud (Ley N.° 29733)**:
  - Solo viaja el `id` en la URL; el nombre y la búsqueda van en la query, que no se registra en los logs de acceso (Pino registra la ruta sin `query`; la SPEC 02 ya redacta parámetros).
  - `Cache-Control: no-store` en las cuatro rutas.
  - Sin teléfono, correo ni `google_sub` en ninguna respuesta.
  - Cada ficha leída queda en `eventos_seguridad` (`FICHA_CLIENTE_CONSULTADA`, solo inserción).
- **Auditoría que falla cierra**: si no se puede registrar la lectura, no se devuelve la ficha.
- **SQL**: solo `$queryRaw` con plantilla y fragmentos `Prisma.sql`; nunca `$queryRawUnsafe`.

## 10 · Uso en las webs

### 10.1 Qué consume cada endpoint

| Endpoint | Archivo de `ambrosia-admin` |
|---|---|
| `GET /admin/clientes` | `src/modulos/clientes/infraestructura/mocks/repositorio-clientes-mock.ts` (`listar`) → nuevo `infraestructura/http/repositorio-clientes-http.ts` |
| `GET /admin/clientes/{id}` | mismo archivo (`obtener`) |
| `GET /admin/clientes/{id}/pedidos` | mismo archivo (`historial`) |
| `GET /admin/clientes/{id}/comentarios` | mismo archivo (`comentarios`) |

La web del cliente no consume nada de esta spec.

### 10.2 `// TODO:` que se resuelven (la conexión real se hace en la SPEC 20)

| Archivo:línea | Texto | Resolución |
|---|---|---|
| `ambrosia-admin/src/modulos/clientes/infraestructura/fabrica-repositorio-clientes.ts:6` | `// TODO: devolver crearRepositorioClientesHttp() (GET /admin/clientes..., specs-backend/admin/BACKEND.md §7) cuando USAR_MOCKS sea false (SPEC 20).` | La fábrica devuelve `crearRepositorioClientesHttp()` con las cuatro rutas de §6 |
| `ambrosia-admin/src/modulos/clientes/infraestructura/mocks/repositorio-clientes-mock.ts:21` | `// TODO: GET /admin/clientes?pagina=&tamano=&q= (specs-backend/admin/BACKEND.md §7).` | `GET /api/v1/admin/clientes` |
| `…/repositorio-clientes-mock.ts:34` | `// TODO: GET /admin/clientes/{id} (specs-backend/admin/BACKEND.md §7).` | `GET /api/v1/admin/clientes/{id}` |
| `…/repositorio-clientes-mock.ts:39` | `// TODO: GET /admin/clientes/{id}/pedidos?pagina=&tamano= (specs-backend/admin/BACKEND.md §7).` | `GET /api/v1/admin/clientes/{id}/pedidos` |
| `…/repositorio-clientes-mock.ts:48` | `// TODO: GET /admin/clientes/{id}/comentarios?pagina=&tamano= (specs-backend/admin/BACKEND.md §7).` | `GET /api/v1/admin/clientes/{id}/comentarios` |
| `ambrosia-admin/src/mock-server/seeds/clientes.ts:49` | `// TODO: reemplazar por GET /admin/clientes del backend (specs-backend/admin/BACKEND.md §7); los datos salen del perfil, el plan y el control de la web del cliente.` | Desaparece al borrar `src/mock-server/` (SPEC 20). Los datos los da la semilla demo del backend (SPEC 03 §7.2) |

### 10.3 Cambio de contrato (`ambrosia-admin/src/api/clientes.contrato.ts`)

| Campo | Antes | Ahora | Motivo |
|---|---|---|---|
| `nombre` | `min(2).max(80)` | `min(1).max(120)` | El nombre viene de Google y la tabla admite 120. Un nombre de 90 caracteres rompería toda la página en el mapeador |
| `imc` | `number().min(5).max(80)` | `number().min(0).max(20000).nullable()` | Cliente sin plan (R2). El registro admite peso 10–200 y talla 10–300, lo que da IMC fuera de 5–80; la web no debe rechazar la página por un dato que el servidor aceptó |
| `objetivo` | `enum(...)` | `enum(...).nullable()` | Cliente sin plan (R2) |
| `tallaCm` | `int().min(100).max(250)` | `int().min(10).max(300).nullable()` | Mismos límites que `ALTURA_MINIMA_CM`/`ALTURA_MAXIMA_CM` de la web del cliente |
| `pesoKg` | `number().min(30).max(300)` | `int().min(10).max(200).nullable()` | Mismos límites que `PESO_MINIMO_KG`/`PESO_MAXIMO_KG`; el registro es entero |
| `comidasPorDia` | `int().min(1).max(8)` | `int().min(1).max(8).nullable()` | Cliente sin plan |

Contrato nuevo completo:

```ts
export const esquemaClienteResumenDto = z.object({
  id: esquemaId,
  nombre: z.string().trim().min(1).max(120),
  registradoEn: esquemaFechaIso,
  edad: z.number().int().min(10).max(120),
  imc: z.number().min(0).max(20000).nullable(),
  objetivo: z.enum(OBJETIVOS_CLIENTE).nullable(),
  ultimoPedidoEn: esquemaFechaIso.nullable(),
  controlHoy: esquemaControlHoyDto,
});

export const esquemaClienteFichaDto = esquemaClienteResumenDto.extend({
  sexo: z.enum(SEXOS_CLIENTE),
  tallaCm: z.number().int().min(10).max(300).nullable(),
  pesoKg: z.number().int().min(10).max(200).nullable(),
  comidasPorDia: z.number().int().min(1).max(8).nullable(),
  alergias: z.array(z.string().trim().min(1).max(60)).max(30),
  noMeGusta: z.array(z.string().trim().min(1).max(60)).max(30),
});
```

Efecto en el admin (SPEC 20):
- `src/modulos/clientes/dominio/cliente.ts`: `imc`, `objetivo`, `tallaCm`, `pesoKg` y `comidasPorDia` pasan a `| null`.
- `pantalla-clientes.tsx` y `pantalla-ficha-cliente.tsx`: muestran "Sin plan" en objetivo y "—" en IMC, talla, peso y comidas cuando llegan `null`. Textos nuevos en `clientes.textos.ts`.
- Pruebas del módulo con un cliente sin plan.

## 11 · Pruebas

### 11.1 Unitarias (`*.spec.ts`)

- `calcularEdad(1973, 2026)` = 53; `calcularEdad(2010, 2026)` = 16.
- `aSexoAdmin("hombre")` = `masculino`; `aSexoAdmin("mujer")` = `femenino`.
- `aObjetivoAdmin("bajar")` = `bajar_peso`; `"ganar"` = `subir_peso`; `null` = `null`; `"mantener"` = `mantener_peso`.
- `patronBusqueda("  Ramírez ")` = `%ramirez%`; `patronBusqueda("50%_a!")` = `%50!%!_a!!%`; `patronBusqueda("   ")` = `null`; `patronBusqueda(undefined)` = `null`.
- Casos de uso con fakes en memoria:
  - Lista vacía: no llama a `ConsultaNutricion` ni a `ConsultaPedidosDeCliente`.
  - Lista de 3: una sola llamada a cada puerto con los 3 ids.
  - Ficha inexistente: 404 y **no** registra evento.
  - Ficha existente: registra exactamente un `FICHA_CLIENTE_CONSULTADA` con `usuarioId` = cliente y `actorId` = actor.
  - Registro de seguridad que falla: el caso de uso lanza y no devuelve ficha.
  - `clienteId = "abc"` (cumple el patrón, no es UUID): 404 sin tocar el repositorio.
  - Actor `cocinero`: `ErrorSinPermiso`.
  - Reloj fijo `2027-01-01T03:00:00Z` (Lima: 31-dic-2026 22:00): `edad` de Carlos = 53, control de hoy buscado con `2026-12-31`.

### 11.2 Integración (Testcontainers, `test/integration/clientes-admin.int-spec.ts`)

Datos: semilla demo (ya trae a "Ana Sin Plan": perfil completo, sin registro; SPEC 03 §7.2) + 2 clientes extra:
- "Beto Nuevo": sin datos iniciales.
- "Ciro Anónimo": anonimizado.

Casos:
- La lista no trae a "Beto Nuevo" ni a "Ciro Anónimo"; sí trae a "Ana Sin Plan" con `imc: null`, `objetivo: null`, `controlHoy: { hecho: false, almuerzoKcal: null }`.
- Carlos: `edad 53`, `imc 26.2`, `objetivo bajar_peso`, `controlHoy { hecho: true, almuerzoKcal: 967 }`, `ultimoPedidoEn` = `creado_en` de AM-1024.
- Carlos con dos registros (85 kg ayer, 84 kg hoy): la ficha trae `pesoKg 84` e `imc 25.9` (84 / 1.8² = 25.93).
- `q=ramirez` y `q=RAMÍREZ` encuentran a Carlos; `q=%` no trae a todos (trae solo nombres con `%`, ninguno).
- Orden: tres clientes con el mismo `creado_en` salen ordenados por `id DESC` y no se repiten entre la página 1 y 2 con `tamano=2`.
- Historial de Carlos: 6 pedidos (AM-1024 + 5 entregados), el primero es AM-1024; `tamano=5` → `total 6`, 5 ítems; página 2 → 1 ítem.
- Comentarios: un pedido con `nota = "Sin ají, por favor"` y otro con `nota = null` → `total 1`, `texto "Sin ají, por favor"`.
- Lista con `tamano=50` sobre 60 clientes visibles: exactamente 4 consultas (contador de la SPEC 18).

### 11.3 E2E (`test/e2e/clientes-admin.e2e-spec.ts`)

| Caso | Esperado |
|---|---|
| Sin cookie | 401 `NO_AUTENTICADO` |
| Cocinero | 403 `SIN_PERMISO` |
| Repartidor en `/admin/clientes/{id}` | 403 |
| Cliente (sesión Google) en `/admin/clientes` | 403 |
| Admin, `tamano=51` | 422, `campos.tamano` |
| Admin, `pagina=0` | 422, `campos.pagina` |
| Admin, `q` de 81 caracteres | 422, `campos.q` |
| Admin, `/admin/clientes/ABC` | 422, `campos.id` |
| Admin, `/admin/clientes/abc` | 404 `NO_ENCONTRADO` "El cliente no existe." |
| Admin, UUID v7 inexistente | 404 |
| Admin, ficha de Carlos | 200 con el JSON de §6.3; `Cache-Control: no-store`; una fila nueva en `eventos_seguridad` con `tipo = FICHA_CLIENTE_CONSULTADA` |
| Admin, página 99 | 200, `items: []`, `total` real |
| Respuesta válida contra el `esquemaClienteFichaDto` **nuevo** del admin (prueba de contrato con el zod copiado a `test/fixtures/contratos/`) | pasa |

## 12 · Criterios de aceptación

1. Las cuatro rutas responden según §6 y la tabla de errores §6.4.
2. Un cliente sin datos iniciales o anonimizado no aparece en la lista y su ficha responde 404.
3. Un cliente sin plan aparece con `imc`, `objetivo`, `tallaCm`, `pesoKg` y `comidasPorDia` en `null`.
4. La ficha de Carlos en la semilla demo coincide con §6.3 (salvo `id` y fechas).
5. Cada `GET /admin/clientes/{id}` con 200 deja exactamente una fila `FICHA_CLIENTE_CONSULTADA` con actor, cliente, IP y agente.
6. La lista hace 4 consultas a la base sin importar `tamano` (1 o 50).
7. `EXPLAIN (ANALYZE, BUFFERS)` de las consultas de §7 con la semilla de volumen: < 50 ms y sin `Seq Scan` sobre `registros_nutricionales`, `controles_diarios` ni `pedidos` (SPEC 18).
8. Ninguna respuesta incluye teléfono, correo ni `google_sub`.
9. Cobertura ≥ 90 % en `domain` y `application` del código nuevo; `pnpm verificar`, integración y e2e en verde.

## 13 · Supuestos y pendientes

- **Supuesto**: la SPEC 09 define "perfil completo" con datos iniciales, teléfono y consentimiento. Aquí basta `anio_nacimiento` y `sexo`, que son los dos datos que la ficha necesita. Si la SPEC 09 permite borrar el teléfono, el cliente sigue visible.
- **Supuesto**: la edad se calcula solo con el año (`anio_nacimiento`). Puede salir un año mayor antes del cumpleaños. Si el dueño quiere la edad exacta, hace falta guardar la fecha completa (cambio de la SPEC 09).
- **Supuesto**: el IMC del registro ya viene redondeado a 1 decimal (SPEC 10, `Decimal(7,1)` desde `0001_inicial`, SPEC 03).
- **Decisión**: los clientes sin plan aparecen con campos `null` (cambio de contrato) en lugar de `mantener_peso`, para no mostrar un dato falso de salud.
- **Decisión**: la ficha no muestra el teléfono (minimización). Si el dueño lo pide, se agrega `telefono: string | null` descifrado y se registra en el mismo evento.
- **Decisión**: solo la ficha registra `FICHA_CLIENTE_CONSULTADA`. La lista también muestra edad e IMC de 10 clientes; si el abogado (P5) pide auditar listas, se agrega un tipo `LISTA_CLIENTES_CONSULTADA` en `eventos_seguridad` con `datos: { pagina, tamano, conBusqueda }`.
- **Pendiente**: `pg_trgm` para `q` cuando haya más de 10 000 clientes o el `EXPLAIN` supere 50 ms.
- **Resuelto (SPEC 10)**: con peso 200 kg y talla 10 cm el IMC sería 20 000. La columna es `Decimal(7,1)` desde `0001_inicial` (SPEC 03 §4); el contrato del admin acepta hasta 20 000.
