# SPEC 09 · Perfil del cliente, dirección y geocodificación

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01, 02, 03, 05, 07 · Cerebro: §3.3 (módulo `clientes`), §4, §6, §7, §7.1 (Ley N.° 29733), §8 (#10, #12)

## 1 · Objetivo

Completar el módulo `clientes` (creado en la SPEC 05 con la cuenta de Google) con todo lo que el cliente edita sobre sí mismo:

- Perfil: datos iniciales (año de nacimiento, sexo y **teléfono obligatorio**, cifrado), consentimientos inmutables, alergias y "no me gusta".
- Dirección de entrega, validada contra las zonas activas de la SPEC 07.
- Geocodificación inversa del pin del mapa (`GET /geo/direccion`), con Nominatim en el servidor, tiempo límite, caché y plan B.
- Puertos públicos `ConsultaClientes` (lectura), que usan nutrición (SPEC 10), asistente (SPEC 11), pedidos (SPEC 13 y 15) y pagos (SPEC 14), y `ComandosClientes` (comando), que usa el asistente (SPEC 11). Los dos figuran en la SPEC 02 §5.1.

Las alergias y el "no me gusta" son texto libre para cocina: no se cruzan con ningún catálogo (no hay ingredientes ni alérgenos).

## 2 · Alcance

**Entra**
- `GET /me/perfil`.
- `POST` y `DELETE /me/perfil/alergias` y `/me/perfil/no-me-gusta`.
- `PUT /me/perfil/datos-iniciales` (con teléfono).
- `POST /me/perfil/consentimientos`.
- `GET` y `PUT /me/direccion-entrega`.
- `GET /geo/direccion?lat=&lng=`.
- Puertos públicos `application/public/consulta-clientes.ts` y `application/public/comandos-clientes.ts`.

**No entra**
- Alta del cliente con Google: SPEC 05.
- Medidas, plan y control (los `datos` nutricionales del perfil se **leen** de `nutricion`): SPEC 10.
- Copiar alergias y nota al pedido: SPEC 13.
- Ficha del cliente en el admin: SPEC 16.
- Revocación de consentimientos por API: pendiente (§13). La **supresión** de la cuenta sí entra (§5.1).
- Cambios en la web del cliente: SPEC 19 (aquí solo se listan).

## 3 · Modelo de datos

Tablas de la SPEC 03, sin cambios de esquema:

| Tabla | Columnas que usa |
|---|---|
| `clientes` | `id`, `correo`, `nombre`, `telefono_cifrado`, `telefono_hash`, `anio_nacimiento`, `sexo`, `alergias` (`varchar(40)[]`), `no_me_gusta` (`varchar(40)[]`), `anonimizado_en` |
| `consentimientos` | `id`, `cliente_id`, `version`, `tipos` (`varchar(30)[]`), `plataforma`, `ip`, `agente`, `aceptado_en`. Solo inserción (`REVOKE UPDATE, DELETE`) |
| `direcciones_entrega` | `cliente_id` (PK), `direccion`, `referencia`, `dpto_piso`, `lat`, `lng`, `zona_id` (FK a `zonas_reparto`, `RESTRICT`), `actualizado_en` |
| `eventos_seguridad` | `CONSENTIMIENTO_REGISTRADO` |
| `auditoria` | Cambios de datos iniciales y dirección |

Índices usados: `consentimientos (cliente_id, aceptado_en DESC)` para el último consentimiento; `clientes (telefono_hash)` para búsquedas exactas del admin (SPEC 16); `direcciones_entrega (zona_id)` para la regla de zonas de la SPEC 07.

## 4 · Dominio (`src/modules/clientes/domain`)

### 4.1 Objetos de valor

| Archivo | Regla |
|---|---|
| `value-objects/nombre-ingrediente.vo.ts` | `trim`; 2–40 caracteres; patrón `^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?:[ -]+[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*$`. Normalizado: espacios colapsados, todo en minúsculas (`es`) y la primera letra en mayúscula ("ají  AMARILLO" → "Ají amarillo"). Clave de comparación: `normalizarClave` (sin tildes ni mayúsculas) |
| `value-objects/telefono-celular.vo.ts` | `^9\d{8}$` (9 dígitos que empiezan en 9, sin espacios) |
| `value-objects/anio-nacimiento.vo.ts` | Entero 1900–2100. `edad(anioLima) = anioLima − anio`; válida si 16 ≤ edad ≤ 99 |
| `value-objects/tipo-consentimiento.vo.ts` | `terminos`, `privacidad`, `datos_salud`, `aviso_nutricional` |
| `value-objects/coordenadas.vo.ts` | `lat` −90 a 90, `lng` −180 a 180 |
| `value-objects/direccion-entrega.vo.ts` | `direccion` 5–120, `referencia` 0–120, `dptoPiso` 0–40 o ausente, todos `TextoSeguro`; `coordenadas`; `zonaId` |

### 4.2 Agregado `PerfilCliente` (`entities/perfil-cliente.ts`)

- Campos: `clienteId`, `alergias: string[]`, `noMeGusta: string[]`, `datosIniciales: { anioNacimiento, sexo, telefono } | null`.
- `agregar(lista, nombre)`:
  - Clave repetida → `ErrorIngredienteRepetido`.
  - Ya tiene 20 → `ErrorListaLlena`.
  - Agrega el nombre normalizado al final.
- `quitar(lista, nombre)`: compara por clave; si no está → `ErrorIngredienteNoEncontrado`.
- `guardarDatosIniciales({ anioNacimiento, sexo, telefono }, anioLima)`: edad fuera de 16–99 → `ErrorEdadFueraDeRango`.

### 4.3 Errores (mensajes copiados de `ambrosia-frontend/src/mock-server/handlers/perfil.ts` y `entrega.ts`)

`{lista}` = `alergias` o `no me gusta`.

| Clase | `codigo` | HTTP | Mensaje | `campos` |
|---|---|---|---|---|
| `ErrorIngredienteRepetido` | `CONFLICTO` | 409 | "{Nombre} ya está en tu lista de {lista}." | — |
| `ErrorListaLlena` | `REGLA_NEGOCIO` | 422 | "Tu lista de {lista} admite hasta 20 ingredientes." | — |
| `ErrorIngredienteNoEncontrado` | `NO_ENCONTRADO` | 404 | "No está en tu lista de {lista}." | — |
| `ErrorEdadFueraDeRango` | `VALIDACION` | 422 | "Tu edad debe estar entre 16 y 99 años." | `anioNacimiento: "Fuera de rango"` |
| `ErrorVersionConsentimiento` | `CONFLICTO` | 409 | "La versión de los consentimientos ya no está vigente." | — |
| `ErrorConsentimientosIncompletos` | `VALIDACION` | 422 | "Faltan consentimientos obligatorios." | `consentimientos` |
| `ErrorSinDireccion` | `NO_ENCONTRADO` | 404 | "Todavía no guardas tu dirección." | — |
| `ErrorFueraDeZona` | `REGLA_NEGOCIO` | 422 | Con distritos activos: "Aún no llegamos a esa zona. Por ahora repartimos en {distritos}; puedes elegir recojo en el local." Sin ninguno: "Aún no llegamos a esa zona. Por ahora puedes elegir recojo en el local." | — |

`{distritos}` une los distritos activos así: uno → "Chiclayo"; dos o más → "A, B y C" (igual que `listarDistritos` del mock).

### 4.4 Eventos de dominio

- `clientes.cliente_suprimido` (`{ clienteId }`), al suprimir la cuenta (§5.1). Lo consumen los módulos dueños de datos del cliente (§5.1).
- El consentimiento se registra en `eventos_seguridad` (§5), no en el outbox.

## 5 · Casos de uso (`application/use-cases`)

Todos reciben `actor` con rol `cliente` y usan **solo** `actor.id` (nunca un id del cuerpo o la ruta). Si el cliente tiene `anonimizado_en` o no existe → 401 `NO_AUTENTICADO` (la SPEC 05 ya lo corta en el guard).

Los cambios del perfil corren en una `tx` que empieza con `SELECT id FROM clientes WHERE id = ${actor.id} FOR UPDATE`, para que dos pestañas que agregan a la vez no pasen las dos el límite de 20.

| Caso de uso | Entrada | Pasos | Errores |
|---|---|---|---|
| `ObtenerPerfilUseCase` | — | En paralelo: cliente (§7.2), último consentimiento, `versionConsentimiento()` (SPEC 07) y `FuenteDatosNutricionales.de(clienteId)`; arma `PerfilDto` (§6.2) | — |
| `AgregarIngredienteUseCase` | `lista`, `{ nombre }` | Valida `NombreIngrediente`; bloquea la fila; `agregar`; `UPDATE clientes SET alergias \| no_me_gusta`; devuelve `PerfilDto` | 422, 409, 422 (llena) |
| `QuitarIngredienteUseCase` | `lista`, `nombre` (ruta, decodificado) | Valida con el mismo patrón (422 si no cumple); bloquea; `quitar`; guarda; devuelve `PerfilDto` | 422, 404 |
| `GuardarDatosInicialesUseCase` | `DatosInicialesDto` | Valida forma; `Reloj.anioLima()`; edad 16–99; cifra el teléfono (`CifradorPii.cifrar`) y calcula `huella`; `UPDATE` de `anio_nacimiento`, `sexo`, `telefono_cifrado` y `telefono_hash`; auditoría `cliente.datos_iniciales.guardar` (sin el teléfono); devuelve `PerfilDto` | 422 |
| `RegistrarConsentimientoUseCase` | `RegistrarConsentimientoDto`, `ip`, `agente` | Valida forma y los 4 tipos con `aceptado: true`; `version` ≠ `versionConsentimiento()` → 409; `INSERT` en `consentimientos` con `tipos`, `plataforma`, `ip`, `agente` (cortado a 300) y `aceptado_en = Reloj.ahora()`; `RegistroSeguridad.registrar({ tipo: "CONSENTIMIENTO_REGISTRADO", usuarioId: clienteId, ip, agente, datos: { version } })`; devuelve `PerfilDto` | 422, 409 |
| `ObtenerDireccionUseCase` | — | Lee `direcciones_entrega` del cliente | 404 |
| `GuardarDireccionUseCase` | `GuardarDireccionDto` | Valida; `ConsultaConfiguracion.zonaActivaQueContiene(lat, lng)`; sin zona → 422 `ErrorFueraDeZona` con `distritosActivos()`; `upsert` con `zona_id`; auditoría `cliente.direccion.guardar` (sin el texto de la dirección); devuelve `DireccionDto` | 422 |
| `DireccionDePuntoUseCase` | `{ lat, lng }` | En paralelo: `zonaActivaQueContiene` y `Geocodificador.direccionDe(lat, lng)` (con caché, cola y plan B, §7.4); devuelve `DireccionDePuntoDto` | 422, 429 |

Orden de `RegistrarConsentimientoUseCase`: primero la forma (422), después la versión (409), igual que el mock.

`FuenteDatosNutricionales` (puerto de `clientes/application/ports`):

```ts
export interface DatosNutricionalesPerfil {
  sexo: "hombre" | "mujer";
  edad: number;
  tallaCm: number;
  pesoKg: number;
  imc: number;
  nivelActividad: "sedentario" | "ligero" | "moderado" | "muy_activo" | "extra_activo";
  objetivo: { clave: string; etiqueta: string };
}
export interface FuenteDatosNutricionales {
  de(clienteId: string): Promise<DatosNutricionalesPerfil | null>;
}
```

- En esta spec se registra `FuenteDatosNutricionalesVacia` (devuelve `null`), porque el módulo `nutricion` todavía no existe.
- La SPEC 10 la reemplaza por un adaptador en `clientes/infrastructure/adapters/` que llama al puerto público de `nutricion` (`ConsultaNutricion`): último `registros_nutricionales` (`sexo`, `edad`, `altura_cm`, `peso_kg`, `imc`, `actividad_codigo`) + `planes_caloricos` (`objetivo_clave`, `objetivo_etiqueta`).
- Si no hay registro o no hay plan → `null`.
- Ajuste al leer: si el cliente tiene `datosIniciales`, `sexo` = `clientes.sexo` y `edad` = `anioLima − anio_nacimiento` (así se cumple la regla del mock "si cambian los datos iniciales, `datos.sexo` y `datos.edad` cambian", sin tocar los registros nutricionales, que son historia).
- `clientes` → `nutricion` solo por `ConsultaNutricion.datosNutricionales`, que recibe `{ anioNacimiento, sexo }` del que llama. `nutricion` → `clientes` solo por `ConsultaClientes.datosIniciales` (SPEC 10). Para que no haya ciclo de módulos Nest, `ClientesModule` importa `NutricionLecturaModule` y no `NutricionModule` (SPEC 10 §7.6).

### 5.1 Supresión de la cuenta (ARCO, Ley N.° 29733)

`SuprimirCuentaUseCase` (`clientes/application/use-cases/suprimir-cuenta.use-case.ts`), entrada `{ actor, confirmacion, ip, agente }`. En una transacción:

1. Lee el cliente por `actor.id`; si no existe o ya tiene `anonimizado_en` → 401 `NO_AUTENTICADO`.
2. `UPDATE clientes`:
   - `anonimizado_en = ahora`, `nombre = 'Cliente eliminado'`, `nombre_clave = 'cliente eliminado'`;
   - `correo = 'anonimo+<id>@ambrosia.invalid'`, `google_sub = 'anonimo:<id>'`;
   - `telefono_cifrado`, `telefono_hash`, `anio_nacimiento` y `sexo` en `null`; `alergias = '{}'` y `no_me_gusta = '{}'`.
3. `DELETE direcciones_entrega` del cliente (tabla de este módulo).
4. `revocadorSesiones.revocarDeCliente(actor.id, "titular_invalido", tx)` (puerto de la SPEC 04, SPEC 02 §5.1).
5. `registroSeguridad`: `CUENTA_SUPRIMIDA` con `ip` y `agente`. `outbox.agregar([clientes.cliente_suprimido])`.

El controlador responde `204` y borra las cookies, igual que `DELETE /sesion`.

Los consentimientos se conservan, porque son la prueba del tratamiento. Las reclamaciones también se conservan (obligación legal, SPEC 17).

**Manejadores de `clientes.cliente_suprimido`**: cada módulo dueño borra o anonimiza lo suyo con `manejadorIdempotente` (SPEC 02 §6.2), en su propia spec:

| Módulo (spec) | Efecto |
|---|---|
| `nutricion` (10) | Borra `registros_nutricionales` (y sus `objetivos_nutricionales` en cascada), `planes_caloricos`, `controles_diarios` y `controles_ejercicios` del cliente |
| `asistente` (11) | Borra `conversaciones` del cliente |
| `notificaciones` (13) | Borra `notificaciones` del cliente |
| `pedidos` (13) | Conserva los pedidos (obligación contable: código, día, plato, totales, método y estado). Pone en `null` `direccion`, `referencia`, `dpto_piso`, `lat`, `lng` y `nota`, y vacía `alergias` |

Las capturas de pago (`archivos`) se conservan como respaldo contable. Las lecturas del admin ya muestran "Cliente eliminado" (§7.5 `nombres`). La SPEC 16 excluye a los anonimizados de su lista y de su ficha.

## 6 · Endpoints

### 6.1 Tabla

Todos `cliente`, salvo que se diga otra cosa. Las mutaciones exigen CSRF. Sesión de equipo → 403 `SIN_PERMISO`.

| Método | Ruta (`/api/v1` +) | Entrada | Salida |
|---|---|---|---|
| `GET` | `/me/perfil` | — | `200 PerfilDto` |
| `POST` | `/me/perfil/alergias` | `AgregarIngredienteDto` | `200 PerfilDto` |
| `DELETE` | `/me/perfil/alergias/{nombre}` | — | `200 PerfilDto` |
| `POST` | `/me/perfil/no-me-gusta` | `AgregarIngredienteDto` | `200 PerfilDto` |
| `DELETE` | `/me/perfil/no-me-gusta/{nombre}` | — | `200 PerfilDto` |
| `PUT` | `/me/perfil/datos-iniciales` | `DatosInicialesDto` | `200 PerfilDto` |
| `POST` | `/me/perfil/consentimientos` | `RegistrarConsentimientoDto` | `200 PerfilDto` |
| `GET` | `/me/direccion-entrega` | — | `200 DireccionDto` |
| `PUT` | `/me/direccion-entrega` | `GuardarDireccionDto` | `200 DireccionDto` |
| `GET` | `/geo/direccion` | `?lat=&lng=` | `200 DireccionDePuntoDto` |

| `DELETE` | `/me` | `SuprimirCuentaDto` `{ confirmacion: "ELIMINAR MI CUENTA" }` | `204`, borra las cookies de sesión |

`POST` responde 200 (no 201) porque devuelve el perfil completo, igual que hoy la web.

`SuprimirCuentaDto.confirmacion`: `@Equals("ELIMINAR MI CUENTA")`, mensaje `Escribe ELIMINAR MI CUENTA para confirmar.` (422 `VALIDACION`). Throttle propio: 3 por hora por cliente.

### 6.2 DTO

Se copian de `ambrosia-frontend/src/api/perfil.contrato.ts` y `pedido.contrato.ts`. **Cambio**: `telefono` en `DatosInicialesDto`.

```ts
type SexoDto = "hombre" | "mujer";

type DatosInicialesDto = {
  anioNacimiento: number;
  sexo: SexoDto;
  telefono: string;
};

type ObjetivoPerfilDto = { clave: ClaveObjetivoDto; etiqueta: string };

type DatosNutricionalesDto = {
  sexo: SexoDto;
  edad: number;
  tallaCm: number;
  pesoKg: number;
  imc: number;
  nivelActividad: "sedentario" | "ligero" | "moderado" | "muy_activo" | "extra_activo";
  objetivo: ObjetivoPerfilDto;
};

type ConsentimientoDto = {
  version: string;
  aceptadoEn: string;
  plataforma: "web";
};

type PerfilDto = {
  id: string;
  nombre: string;
  correo: string;
  proveedor: "google";
  datos: DatosNutricionalesDto | null;
  alergias: string[];
  noMeGusta: string[];
  datosIniciales: DatosInicialesDto | null;
  consentimiento: ConsentimientoDto | null;
};

type AgregarIngredienteDto = { nombre: string };

type RegistrarConsentimientoDto = {
  version: string;
  plataforma: "web";
  consentimientos: { tipo: "terminos" | "privacidad" | "datos_salud" | "aviso_nutricional"; aceptado: true }[];
};

type GuardarDireccionDto = {
  direccion: string;
  referencia: string;
  dptoPiso?: string;
  lat: number;
  lng: number;
};

type DireccionDto = GuardarDireccionDto & { zonaId: string };

type ConsultaDireccionDePuntoDto = { lat: number; lng: number };

type DireccionDePuntoDto = {
  direccion: string | null;
  distrito: string | null;
  zonaId: string | null;
};
```

`ClaveObjetivoDto` = `bajar_5_3m`, `bajar_10_6m`, `bajar_15_12m`, `bajar_25_12m` o `ganar_musculo` (`comun.contrato.ts`).

Límites de entrada:

| Campo | Regla |
|---|---|
| `nombre` (ingrediente, cuerpo y ruta) | `trim`, 2–40, patrón de §4.1. Respuesta: 422 `VALIDACION` con `campos.nombre` |
| `anioNacimiento` | entero 1900–2100; después, edad 16–99 con el año de Lima |
| `sexo` | `hombre` o `mujer` |
| `telefono` | `^9\d{8}$`, obligatorio. Mensaje: "Escribe un celular de 9 dígitos que empiece con 9." |
| `version` | `trim`, 1–40 |
| `plataforma` | `"web"` |
| `consentimientos` | exactamente 4, con los 4 tipos y `aceptado: true` |
| `direccion` | `trim`, 5–120, `^[^<>\p{Cc}]*$` ("Usa solo texto.") |
| `referencia` | `trim`, 0–120, mismo patrón |
| `dptoPiso` | opcional, `trim`, 0–40, mismo patrón |
| `lat` | número −90 a 90 |
| `lng` | número −180 a 180 |
| `lat`, `lng` en la consulta `/geo/direccion` | texto convertido a número (`@Type(() => Number)`); `NaN` o fuera de rango → 422 |

Reglas de salida:
- `datosIniciales`: `null` si falta cualquiera de `anio_nacimiento`, `sexo` o `telefono_cifrado`. Así, un cliente sin teléfono vuelve a ver "Completa tu perfil". `telefono` va descifrado (es su propio dato).
- `consentimiento`: el último registro **si** su `version` es igual a `configuracion.version_consentimiento`; si no, `null` (la web vuelve a pedir la aceptación).
- `alergias` y `noMeGusta`: en el orden en que se agregaron.
- `DireccionDto.dptoPiso`: se omite si es `null` o vacío.
- `lat` y `lng` salen como `number` (de `Decimal(9,6)`).

Ejemplo (`GET /me/perfil` de Carlos en la semilla, con la SPEC 10 ya hecha):

```json
{
  "id": "0193a1f0-0000-7000-8000-000000000001",
  "nombre": "Carlos Ramírez",
  "correo": "carlos.ramirez@gmail.com",
  "proveedor": "google",
  "datos": {
    "sexo": "hombre", "edad": 53, "tallaCm": 180, "pesoKg": 85, "imc": 26.2,
    "nivelActividad": "sedentario",
    "objetivo": { "clave": "bajar_15_12m", "etiqueta": "Bajar 15 % en 12 meses" }
  },
  "alergias": ["Lechuga"],
  "noMeGusta": ["Cebolla"],
  "datosIniciales": { "anioNacimiento": 1973, "sexo": "hombre", "telefono": "987000001" },
  "consentimiento": { "version": "v1.0-2026-11", "aceptadoEn": "2026-11-21T14:00:00.000Z", "plataforma": "web" }
}
```

La `etiqueta` exacta del objetivo la define la SPEC 10.

### 6.3 Errores por endpoint

| Endpoint | 401 | 403 | 422 | 404 | 409 |
|---|---|---|---|---|---|
| `GET /me/perfil` | sin sesión | sesión de equipo | — | — | — |
| `POST .../alergias`, `.../no-me-gusta` | sí | sí | `nombre`; lista llena (`REGLA_NEGOCIO`) | — | repetido |
| `DELETE .../{nombre}` | sí | sí | `nombre` | no está | — |
| `PUT .../datos-iniciales` | sí | sí | forma, `telefono`, edad | — | — |
| `POST .../consentimientos` | sí | sí | forma, faltan tipos | — | versión no vigente |
| `GET /me/direccion-entrega` | sí | sí | — | sin dirección | — |
| `PUT /me/direccion-entrega` | sí | sí | forma, fuera de zona (`REGLA_NEGOCIO`) | — | — |
| `GET /geo/direccion` | sí | sí | `lat`, `lng` | — | — |

`GET /geo/direccion` responde además 429 `DEMASIADOS_INTENTOS` con `campos.reintentarEn` si pasa de 30 por minuto.

## 7 · Infraestructura

### 7.1 Estructura

```
src/modules/clientes/
  domain/
    entities/perfil-cliente.ts
    value-objects/
    errors/
    repositories/repositorio-perfil.ts
    repositories/repositorio-direcciones.ts
  application/
    use-cases/
    ports/fuente-datos-nutricionales.ts
    ports/geocodificador.ts
    public/consulta-clientes.ts
  infrastructure/
    persistence/prisma-perfil.repository.ts
    persistence/prisma-direcciones.repository.ts
    adapters/fuente-datos-nutricionales-vacia.ts
    adapters/geocodificador-nominatim.ts
    adapters/consulta-clientes.adapter.ts
    http/perfil.controller.ts
    http/direccion-entrega.controller.ts
    http/geo.controller.ts
    http/dto/
    http/presenters/perfil.presenter.ts
    clientes.module.ts
```

### 7.2 Repositorios (`select` exacto)

```ts
prisma.cliente.findUnique({
  where: { id },
  select: {
    id: true, nombre: true, correo: true, anioNacimiento: true, sexo: true,
    telefonoCifrado: true, alergias: true, noMeGusta: true, anonimizadoEn: true,
  },
});

prisma.consentimiento.findFirst({
  where: { clienteId: id },
  orderBy: { aceptadoEn: "desc" },
  select: { version: true, plataforma: true, aceptadoEn: true },
});

prisma.direccionEntrega.findUnique({
  where: { clienteId: id },
  select: { direccion: true, referencia: true, dptoPiso: true, lat: true, lng: true, zonaId: true },
});
```

Escrituras:
- Listas: `prisma.cliente.update({ where: { id }, data: { alergias } , select: { id: true } })`.
- Datos iniciales: `update` de `anioNacimiento`, `sexo`, `telefonoCifrado`, `telefonoHash`.
- Consentimiento: `prisma.consentimiento.create` (nunca `update`; el rol de la BD no lo permite).
- Dirección: `prisma.direccionEntrega.upsert({ where: { clienteId }, create, update })`.

### 7.3 Datos personales

- `telefono_cifrado` = `CifradorPii.cifrar(telefono)` (AES-256-GCM, formato `v1:…`).
- `telefono_hash` = `CifradorPii.huella(telefono)` (HMAC-SHA256).
- El teléfono solo se descifra en: `GET /me/perfil` (su dueño), `ConsultaClientes.datosParaPedido` (SPEC 13) y `ConsultaClientes.contactos` (admin y repartidor asignado, SPEC 15). La ficha del admin (SPEC 16) no lo muestra.
- Pino ya oculta `telefono` (`redact`); la auditoría no guarda el número, solo `{ campos: ["anioNacimiento","sexo","telefono"] }`.

### 7.4 Geocodificación inversa (`GeocodificadorNominatim`)

Puerto `Geocodificador` (`application/ports/geocodificador.ts`):

```ts
export interface Geocodificador {
  direccionDe(lat: number, lng: number): Promise<string | null>;
}
```

Adaptador:

1. **Caché propia** (`CacheMemoria` con `{ maximo: 2000 }`, token `CACHE_GEO`, aparte de la caché general de 500 entradas para no desalojar la configuración):
   - Clave `geo:<lat.toFixed(4)>:<lng.toFixed(4)>` (unos 11 m).
   - TTL 7 días. También se guarda el resultado `null` (con TTL de 1 hora) para no repetir puntos sin calle.
2. **Cola global de 1 petición por segundo** (política de uso de Nominatim):
   - Una cadena de promesas en memoria que deja al menos 1000 ms entre una salida y la siguiente.
   - Si ya hay 3 peticiones esperando, no se encola: se responde el plan B de inmediato.
3. **Petición**:
   - `GET ${GEOCODIFICACION_URL}/reverse?format=jsonv2&lat=<lat>&lon=<lng>&zoom=18&addressdetails=1&accept-language=es`.
   - Cabeceras `User-Agent: ${GEOCODIFICACION_AGENTE}` y `Accept: application/json`.
   - `signal: AbortSignal.timeout(4000)` y `redirect: "error"` (no sigue redirecciones).
4. **Validación de la respuesta** (Zod, en infraestructura):
   - `{ address?: { road?: string; pedestrian?: string; house_number?: string } }`.
   - Calle = `road ?? pedestrian`. Sin calle → `null`.
   - `direccion` = `"<calle> <house_number>"` (o solo la calle), sin `<`, `>` ni caracteres de control, colapsando espacios y cortada a 120.
   - Si queda con menos de 5 caracteres → `null`.
5. **Plan B**: tiempo agotado, error de red, estado distinto de 200, JSON inválido o cola llena → `null`, con un `warn` en el log (`geocodificacion_fallida`, con el motivo y sin coordenadas). La respuesta HTTP sigue siendo 200.

`DireccionDePuntoUseCase` arma:
- `direccion` = resultado del geocodificador (o `null`).
- `zonaId` y `distrito` = zona activa que contiene el punto (`ConsultaConfiguracion`), o `null`. Igual que el mock, `distrito` sale de la zona, no de Nominatim.

Así, aunque Nominatim falle, la web sabe si el punto está en zona.

Límite de frecuencia: `@Throttle({ default: { limit: 30, ttl: 60_000 } })` con un rastreador por cliente (`actor.id`; si no hay, la IP). Esto cumple el "30 por minuto en `/geo/direccion`" del cerebro §7.

Producción: si el uso pasa de lo razonable para el servidor público (cientos de peticiones por día), se cambia `GEOCODIFICACION_URL` a un Nominatim propio, sin tocar código. `GEOCODIFICACION_AGENTE` debe identificar la app con un contacto (por ejemplo `ambrosia-backend/1.0 (+https://ambrosia.pe/contacto)`). El mapa de la web ya muestra la atribución de OpenStreetMap.

### 7.5 Puerto público (`application/public/consulta-clientes.ts`)

Símbolo `CONSULTA_CLIENTES`.

```ts
export interface DatosClienteParaPedido {
  clienteId: string;
  nombre: string;
  correo: string;
  telefono: string | null;
  alergias: string[];
  noMeGusta: string[];
}

export interface DireccionClienteVigente {
  direccion: string;
  referencia: string;
  dptoPiso: string | null;
  lat: number;
  lng: number;
  zonaId: string;
}

export interface DatosInicialesCliente {
  anioNacimiento: number;
  sexo: "hombre" | "mujer";
  edad: number;
}

export interface ClienteParaAsistente {
  nombre: string;
  datosIniciales: DatosInicialesCliente | null;
}

export interface ContactoCliente {
  nombre: string;
  telefono: string | null;
}

export interface ConsultaClientes {
  datosParaPedido(clienteId: string): Promise<DatosClienteParaPedido | null>;
  direccionDeEntrega(clienteId: string): Promise<DireccionClienteVigente | null>;
  datosIniciales(clienteId: string): Promise<DatosInicialesCliente | null>;
  paraAsistente(clienteId: string): Promise<ClienteParaAsistente | null>;
  nombres(ids: string[]): Promise<Map<string, string>>;
  contactos(ids: string[]): Promise<Map<string, ContactoCliente>>;
  idsPorNombre(texto: string, limite: number): Promise<string[]>;
}
```

- `datosParaPedido`: `telefono` descifrado; `null` si el cliente no existe o está anonimizado. Lo usa la SPEC 13 para copiar `alergias` al pedido.
- `direccionDeEntrega`: la SPEC 13 revalida la zona al crear el pedido.
- `datosIniciales`: `edad` con `Reloj.anioLima()`. Lo usa la SPEC 10 (validar medidas).
- `paraAsistente`: `nombre` y `datosIniciales` en una lectura. Lo usa la SPEC 11 (`PLAN_CALORICO` empieza en el peso si existen datos iniciales). `null` si no existe o está anonimizado.
- `nombres(ids)`: una consulta `WHERE id IN (...)` con `select { id, nombre }`; incluye anonimizados (muestran "Cliente eliminado"). Lo usan las SPEC 14 y 15 en sus listas. Con `ids` vacío no consulta.
- `contactos(ids)`: como `nombres`, más el teléfono descifrado con `CifradorPii` y con prefijo `+51` (`987000001` → `+51987000001`); `telefono = null` si no tiene o está anonimizado. Lo usa la SPEC 15 para el administrador y el repartidor asignado.
- `idsPorNombre(texto, limite)`: `normalizarClave(texto)`, quita `%`, `_` y `\`, y busca `nombre_clave LIKE %texto%` en clientes no anonimizados, hasta `limite` ids. Lo usa la SPEC 15 para filtrar pedidos por cliente.
- Sin caché: son lecturas por llave primaria o por lote, una por petición.

**`ComandosClientes`** (`application/public/comandos-clientes.ts`, símbolo `COMANDOS_CLIENTES`, puerto de comando):

```ts
export interface ComandosClientes {
  reemplazarListas(
    clienteId: string,
    listas: { alergias: string[]; noMeGusta: string[] },
    tx: ContextoTransaccion,
  ): Promise<void>;
}
```

- Lo usa solo el asistente (SPEC 11) para guardar las listas que el cliente dicta en el chat, dentro de la transacción del paso.
- Dentro de la `tx`: `SELECT id FROM clientes WHERE id = $1 FOR UPDATE`; valida cada nombre con `NombreIngrediente` (422 si no cumple); quita repetidos con `normalizarClave` (sin error, conserva el primero); más de 20 en una lista → `ErrorListaLlena` (422); `UPDATE clientes SET alergias, no_me_gusta`; auditoría `cliente.listas.reemplazar` (sin los nombres).
- Es idempotente: con las mismas listas deja la fila igual.

### 7.6 Módulo Nest

- `ClientesModule` importa `ConfiguracionModule` (por `CONSULTA_CONFIGURACION`) y, desde la SPEC 10, `NutricionLecturaModule` (por `CONSULTA_NUTRICION`). Exporta `CONSULTA_CLIENTES`, `COMANDOS_CLIENTES` y `CUENTAS_CLIENTES` (SPEC 05).
- Proveedores:
  - `FUENTE_DATOS_NUTRICIONALES` → `FuenteDatosNutricionalesVacia` (la SPEC 10 lo cambia).
  - `GEOCODIFICADOR` → `GeocodificadorNominatim`.
  - `CACHE_GEO` → `new CacheMemoria({ maximo: 2000 })`.
- Controladores con `@Roles("cliente")`. `RegistrarConsentimiento` recibe `ip` (`request.ip`, con `trustProxy`) y `agente` (`user-agent`) desde el controlador.

## 8 · Rendimiento

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 03 | Sin llamadas duplicadas | Cada mutación del perfil devuelve el `PerfilDto` completo | e2e |
| 10 | Caché | `geo:` en memoria 7 días; la configuración que usa la dirección viene de la caché de la SPEC 07 | Unitaria: dos puntos a menos de 5 m dan 1 llamada a Nominatim |
| 12 | Tiempo límite y plan B | Nominatim 4 s, cola de 1/s con máximo 3 en espera, plan B con `zonaId` | Integración con un servidor falso que tarda 6 s: respuesta en ≤ 4,2 s con `direccion: null` y `zonaId: "chiclayo"` |
| 16 | Paralelo | `GET /me/perfil`: cliente, consentimiento, versión y datos nutricionales en `Promise.all`. `/geo/direccion`: zona y geocodificación a la vez | Traza |
| 24 | Columnas | `select` de §7.2 | Log de Prisma |

No aplican: #05 (sin listas que crezcan), #17 (los índices de la SPEC 03 cubren todo por llave primaria).

## 9 · Seguridad

- **Anti-IDOR**: ninguna ruta lleva el id del cliente; todo sale de `actor.id`.
- **Roles**: solo `cliente`. El equipo no usa estas rutas (su vista es la SPEC 16).
- **Validación**: §6.2, con `forbidNonWhitelisted`. El `nombre` de la ruta `DELETE` se decodifica una vez y pasa por el mismo patrón.
- **PII (Ley N.° 29733)**:
  - Teléfono cifrado + HMAC; nunca en logs, eventos ni auditoría.
  - Consentimientos inmutables: una fila nueva por aceptación, con versión, tipos, fecha del servidor, plataforma, IP y agente. `UPDATE` y `DELETE` revocados al rol de la app.
  - `eventos_seguridad`: `CONSENTIMIENTO_REGISTRADO`.
- **Geocodificación**:
  - Solo desde el servidor. Tiempo límite, sin seguir redirecciones y respuesta validada.
  - Las coordenadas no van al log.
  - 30 por minuto por cliente.
- **Textos libres** (dirección, referencia, ingredientes): sin `<`, `>` ni caracteres de control.

## 10 · Uso en las webs

La conexión real es de la SPEC 19. Aquí solo se mapea.

### 10.1 `ambrosia-frontend`

| Archivo | `// TODO:` que se resuelve | Endpoint |
|---|---|---|
| `src/modulos/perfil/infraestructura/fabrica-repositorio-perfil.ts:6` | "devolver crearRepositorioPerfilHttp() (GET/POST/DELETE /me/perfil…) cuando USAR_MOCKS sea false (SPEC 16)." | `GET /me/perfil`, `POST`/`DELETE /me/perfil/alergias` y `/no-me-gusta` |
| `src/modulos/perfil/infraestructura/mocks/repositorio-perfil-mock.ts:60` | "en repositorio-perfil-http usar PUT /me/perfil/datos-iniciales del backend de Ambrosía (SPEC 16)." | `PUT /me/perfil/datos-iniciales` |
| `src/modulos/perfil/infraestructura/mocks/repositorio-perfil-mock.ts:67` | "en repositorio-perfil-http usar POST /me/perfil/consentimientos del backend de Ambrosía (SPEC 16)." | `POST /me/perfil/consentimientos` |
| `src/modulos/pedido/infraestructura/fabrica-repositorio-entrega.ts:6` | "devolver crearRepositorioEntregaHttp() (…, GET y PUT /me/direccion-entrega, GET /geo/direccion?lat=&lng= con geocodificación inversa en el servidor) cuando USAR_MOCKS sea false (SPEC 16)." | La parte de dirección y geocodificación. `GET /config/entrega`: SPEC 07 |

Cambios de contrato en la web del cliente (SPEC 19):
- `src/api/perfil.contrato.ts`:
  - `esquemaDatosInicialesDto` + `telefono: z.string().regex(/^9\d{8}$/)`. Lo hereda `PerfilDto.datosIniciales`.
  - `VERSION_CONSENTIMIENTO` sigue en `v1.0-2026-11` y debe coincidir con `configuracion.version_consentimiento`.
- `src/modulos/perfil/dominio/datos-iniciales.ts` y su mapeador: el teléfono entra al dominio y a `aDatosInicialesDto`.
- Formulario **Completa tu perfil** (`PantallaCompletarPerfil`): campo "Celular" obligatorio (9 dígitos, empieza con 9, `inputMode="numeric"`), con su texto en `perfil.textos.ts`.
- **`/perfil`** (`TarjetaDatosIniciales`): muestra y edita el celular.
- `RequierePerfilCompleto`: sin cambios de lógica; un perfil sin teléfono llega con `datosIniciales: null` y vuelve a "Completa tu perfil".
- `src/mock-server/handlers/perfil.ts`: se borra con el mock. `guardarDatos` y `reemplazarListas` no tienen endpoint: los `datos` se derivan de las medidas (SPEC 10), las listas se editan de una en una por HTTP y el chat las reemplaza con `ComandosClientes.reemplazarListas` (SPEC 11).
- Dirección y `/geo/direccion`: sin cambios de contrato.

### 10.2 `ambrosia-admin`

Ningún `// TODO:` de esta spec. El teléfono descifrado llega al admin en la SPEC 15 (detalle del pedido y repartidor asignado). La ficha del cliente (SPEC 16) no lo incluye.

## 11 · Pruebas

### 11.1 Unitarias (dominio y casos de uso con fakes, `RelojFijo` en 2026)

- `NombreIngrediente`: "ají  AMARILLO" → "Ají amarillo"; "a" → inválido; "Maní2" → inválido; "Pan-de molde" → válido.
- `PerfilCliente.agregar`:
  - "lechuga" con "Lechuga" ya en alergias → 409 "Lechuga ya está en tu lista de alergias.".
  - "Ají" con "aji" en no me gusta → 409 "Ají ya está en tu lista de no me gusta.".
  - El 21.º → 422 "Tu lista de alergias admite hasta 20 ingredientes.".
- `quitar("Cebolla")` sin tenerla → 404 "No está en tu lista de no me gusta.".
- `AnioNacimiento`: 1973 → edad 53 (válido); 2011 → 15 (422); 1927 → 99 (válido); 1926 → 100 (422).
- `TelefonoCelular`: `987000001` válido; `887000001`, `98700000` y `987 000 001` inválidos.
- `RegistrarConsentimiento`: 3 tipos → 422 `campos.consentimientos`; versión `v0.9` → 409; versión vigente → inserta una fila y un evento de seguridad con `ip` y `agente`.
- `ObtenerPerfil`: último consentimiento `v1.0-2026-11` con versión vigente `v1.1-2027-01` → `consentimiento: null`.
- `ObtenerPerfil` sin `telefono_cifrado` pero con año y sexo → `datosIniciales: null`.
- `GuardarDireccion` en `(-6.60, -79.85)` con solo Chiclayo activa → 422 "Aún no llegamos a esa zona. Por ahora repartimos en Chiclayo; puedes elegir recojo en el local.".
- Mensaje con tres distritos → "… repartimos en Chiclayo, La Victoria y José Leonardo Ortiz; …".
- `GeocodificadorNominatim` (con `fetch` falso):
  - `{ address: { road: "Avenida Luis Gonzales", house_number: "1250" } }` → "Avenida Luis Gonzales 1250".
  - Sin `road` → `null`.
  - `road` con `<script>` → se quitan `<` y `>`.
  - Tiempo agotado → `null`.
  - 4 peticiones simultáneas a puntos distintos → la 4.ª responde plan B sin llamar.
  - Dos llamadas seguidas salen con ≥ 1000 ms de diferencia.

### 11.2 Integración (Testcontainers)

- `consentimientos`: un `UPDATE` con el rol `ambrosia_app` falla.
- 25 `POST /alergias` concurrentes con nombres distintos sobre una lista vacía → exactamente 20 guardados y 5 errores 422.
- El teléfono guardado en `telefono_cifrado` empieza con `v1:` y no contiene `987000001`; `telefono_hash` coincide con `huella("987000001")`.
- `upsert` de dirección: dos `PUT` dejan una sola fila.

### 11.3 E2E (semilla demo, reloj fijo en 2026)

- `GET /me/perfil` como Carlos → `alergias = ["Lechuga"]`, `noMeGusta = ["Cebolla"]`, `datosIniciales.telefono = "987000001"`, `consentimiento.version = "v1.0-2026-11"`.
- Sin sesión → 401 `NO_AUTENTICADO`; con sesión del administrador → 403 `SIN_PERMISO`.
- `POST /me/perfil/alergias` `{ "nombre": "maní" }` → 200 con `["Lechuga", "Maní"]`.
- `DELETE /me/perfil/alergias/Man%C3%AD` → 200 con `["Lechuga"]`; repetir → 404.
- `DELETE /me/perfil/no-me-gusta/%3Cb%3E` → 422.
- `PUT /me/perfil/datos-iniciales` `{ anioNacimiento: 2012, sexo: "mujer", telefono: "987654321" }` → 422 `campos.anioNacimiento = "Fuera de rango"`.
- Mismo `PUT` sin `telefono` → 422 `campos.telefono`.
- `PUT` válido con `1990` → 200; después `GET /me/perfil` (con la SPEC 10) muestra `datos.edad = 36`.
- `POST /me/perfil/consentimientos` sin `X-CSRF-Token` → 403 `CSRF_INVALIDO`.
- `GET /me/direccion-entrega` de un cliente nuevo → 404 "Todavía no guardas tu dirección.".
- `PUT /me/direccion-entrega` en `(-6.7686, -79.8456)` → 200 con `zonaId = "chiclayo"`.
- `GET /geo/direccion?lat=-6.7686&lng=-79.8456` con Nominatim falso → `{ direccion: "Avenida Luis Gonzales 1250", distrito: "Chiclayo", zonaId: "chiclayo" }`.
- `GET /geo/direccion?lat=abc&lng=1` → 422 `campos.lat`.
- 31 `GET /geo/direccion` en un minuto del mismo cliente → la 31.ª responde 429 con `campos.reintentarEn`.
- `ConsultaClientes.datosParaPedido(carlos)` → `telefono = "987000001"`, `alergias = ["Lechuga"]`.

## 12 · Criterios de aceptación

1. Los 10 endpoints de §6.1 responden con los DTO de §6.2 y los errores de §6.3, con los mensajes textuales de §4.3.
2. El teléfono es obligatorio en `PUT /me/perfil/datos-iniciales`, se guarda cifrado con su HMAC y nunca aparece en logs, eventos ni auditoría.
3. Cada aceptación de consentimiento es una fila nueva con IP y agente; una versión distinta de la vigente responde 409; `GET /me/perfil` devuelve `consentimiento: null` cuando la versión vigente cambia.
4. Las listas no pasan de 20 ni con peticiones concurrentes y no admiten duplicados sin distinguir tildes ni mayúsculas.
5. La dirección solo se guarda dentro de una zona activa, con el mensaje "Aún no llegamos a esa zona…".
6. `GET /geo/direccion` responde en ≤ 4,2 s aunque Nominatim no responda, siempre con `zonaId` calculado, respeta 1 petición por segundo hacia Nominatim y 30 por minuto por cliente.
7. `ConsultaClientes` y `ComandosClientes` están exportados con los tipos de §7.5 y probados (incluido `reemplazarListas` con 21 alergias → 422 y sin cambios).
8. `pnpm verificar`, `pnpm test:integracion` y `pnpm test:e2e` en verde; cobertura ≥ 90 % en `domain` y `application` del módulo.

## 13 · Supuestos y pendientes

- **El teléfono va dentro de `DatosInicialesDto`** (no en la raíz de `PerfilDto`): se pide en el mismo formulario y en la misma petición que el año y el sexo, y un perfil sin teléfono no está completo.
- **`consentimiento: null` cuando la versión no es la vigente** (antes la web recibía el anterior y comparaba ella). El efecto en la web es el mismo: vuelve a pedir la aceptación.
- **`datos` nutricionales derivados**, no guardados en `clientes`: salen del último registro y del plan (SPEC 10), con sexo y edad de los datos iniciales. Hasta la SPEC 10, `datos` es siempre `null`.
- **`distrito` de `/geo/direccion` sale de la zona**, como en el mock. Fuera de zona es `null` aunque Nominatim conozca el distrito.
- **Caché de geocodificación con 4 decimales** (unos 11 m), suficiente para el número de la calle y con más aciertos que 5.
- El mismo teléfono puede estar en dos cuentas (familias que comparten celular). `telefono_hash` sirve para buscar, no es único.
- **Derechos ARCO**:
  - **Supresión: decidido, entra en v1** con `DELETE /me` (§5.1). La solicitud por correo de la Política de Privacidad la atiende el administrador pidiendo al cliente que use la opción de la web; no hay endpoint de supresión para el admin en v1.
  - La supresión es una anonimización: `clientes.anonimizado_en = ahora`; `nombre = "Cliente eliminado"`, `correo` = `anonimo+<id>@ambrosia.invalid`, `google_sub` = `anonimo:<id>`; `telefono_*`, `anio_nacimiento` y `sexo` en `null`; listas vacías; se borran dirección, registros nutricionales, plan, controles y conversaciones; se revocan las sesiones. Los pedidos y las reclamaciones se conservan por obligación legal y contable.
  - Los consentimientos no se borran (son la prueba). La revocación será otra fila con una marca de revocación, en una spec nueva.
- Cambiar la versión de los textos legales: migración de datos que actualiza `configuracion.version_consentimiento`, junto con `VERSION_CONSENTIMIENTO` en el contrato de la web.
- Si el servidor público de Nominatim bloquea la app, el plan B mantiene la función (zona correcta, sin dirección sugerida) y se cambia `GEOCODIFICACION_URL` a un servidor propio.
