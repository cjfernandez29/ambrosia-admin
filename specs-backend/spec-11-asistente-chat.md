# SPEC 11 · Asistente chat

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01, 02, 03, 05, 09, 10 · Cerebro: §3.1, §3.3 (módulo `asistente`), §3.5 (excepción snake_case), §6, §7, §8 (#13 no aplica)

## 1 · Objetivo

Crear el módulo `asistente`: el motor de conversaciones del chat de la web del cliente, portado de `ambrosia-frontend/src/mock-server/asistente/`, con los flujos `PLAN_CALORICO` y `CONTROL_DIARIO` como máquinas de estado puras, la detección de respuestas en español y los efectos aplicados por los puertos públicos de `nutricion` y `clientes` dentro de la transacción de cada paso.

Al terminar, `POST /chat/init`, `POST /chat/message` y `POST /chat/sessions/{id}/close` responden exactamente lo que hoy responde el mock (mismos textos, opciones, componentes y botones), con el estado guardado en `conversaciones`.

## 2 · Alcance

**Entra**
- `src/modules/asistente/**`.
- Tres endpoints del chat.
- Estado autoritativo en la base, concurrencia optimista, límites 60 mensajes por conversación y 10 conversaciones por cliente.
- Throttle de 30 mensajes por minuto por cliente.
- Ajuste en `shared`: `UnidadDeTrabajo` anidada (§7.3).

**No entra**
- LLM o IA generativa: el asistente responde con reglas. El punto #13 de la guía (streaming de IA) **no aplica**.
- Fórmulas: viven en `nutricion` (SPEC 10). Aquí solo se llaman sus puertos públicos.
- Pantallas de la web: SPEC 19.
- Historial de mensajes: no se guardan los textos del cliente ni las respuestas, solo el estado del flujo.

## 3 · Modelo de datos

Usa la tabla `conversaciones` de la SPEC 03 sin cambios:

| Columna | Uso |
|---|---|
| `id` | UUID v7 = `session_id` |
| `cliente_id` | Dueño. Toda consulta filtra por él |
| `contexto` | `PLAN_CALORICO` o `CONTROL_DIARIO` |
| `estado` | JSON del estado del flujo (§4.3 y §4.4). Es la **única verdad**: el `estado` que reenvía el cliente se ignora |
| `abierta` | `false` tras `close` |
| `completada` | `true` cuando el flujo terminó |
| `mensajes` | Mensajes procesados (0 al iniciar). Tope 60 |
| `version` | Concurrencia optimista: cada escritura hace `version + 1` con `WHERE version = <leída>` |
| `creada_en`, `actualizada_en` | Orden para el recorte a 10 |

Índice que usa: `conversaciones (cliente_id, actualizada_en DESC)` (SPEC 03 §6), para el recorte.

**Migración nueva:** ninguna.

## 4 · Dominio (`src/modules/asistente/domain/`)

### 4.1 Tipos base (`flujos/tipos-flujo.ts`)

```ts
export type ContextoAsistente = "PLAN_CALORICO" | "CONTROL_DIARIO";

export interface DatosInicialesFlujo {
  sexo: "hombre" | "mujer";
  edad: number;
}

export interface ContextoFlujo {
  nombre: string;
  ahora: Date;
  dia: string;
  plan: PlanFlujo | null;
  pesoKg: number | null;
  controlDeHoy: ControlFlujo | null;
  datosIniciales: DatosInicialesFlujo | null;
  factores: readonly FactorFlujo[];
  ejercicios: readonly EjercicioFlujo[];
  calculos: CalculosNutricionales;
}

export interface EjercicioElegido {
  idCatalogo: string;
  duracionMin: number;
}

export type Efecto =
  | { tipo: "guardarMedidas"; medidas: MedidasFlujo }
  | { tipo: "reemplazarListasPerfil"; alergias: string[]; noMeGusta: string[] }
  | { tipo: "guardarControl"; estrategiaProteina: "normal" | "alta" | "muy_alta"; ejercicios: EjercicioElegido[] };

export interface Salida {
  respuesta: string;
  preguntaFinal?: string;
  opciones: string[];
  entrada?: EntradaChat;
  components: ComponenteChat[];
  botones: BotonChat[];
}

export interface ResultadoPaso<E> extends Salida {
  estado: E;
  completado: boolean;
  efectos: Efecto[];
}

export interface EstadoBase {
  flujo: ContextoAsistente;
  paso: string;
  intentos: number;
}

export interface Pregunta {
  texto: string;
  opciones: string[];
  entrada?: EntradaChat;
  ejemplo?: string;
}

export interface Flujo<E extends EstadoBase> {
  contexto: ContextoAsistente;
  leerEstado(json: unknown): E | null;
  iniciar(ctx: ContextoFlujo): ResultadoPaso<E>;
  paso(estado: E, mensaje: string, ctx: ContextoFlujo): ResultadoPaso<E>;
}
```

- `PlanFlujo`, `ControlFlujo`, `FactorFlujo`, `EjercicioFlujo` y `MedidasFlujo` son copias **estructurales** (interfaces propias del asistente) de `PlanCaloricoDto`, `ControlDiarioDto`, `FactorActividad`, `EjercicioCatalogoDto` y `MedidasDto` de la SPEC 10. El asistente no importa el dominio de `nutricion`.
- `CalculosNutricionales` es un **puerto de dominio** (interfaz en `domain/ports/calculos-nutricionales.ts`) con los métodos de `CalculadoraNutricional` (SPEC 10 §5.1). Su adaptador, en `infrastructure/adapters/`, delega en ese puerto público. Así los flujos siguen siendo puros y probables con un fake.
- `leerEstado` valida el JSON guardado con un validador escrito a mano en el dominio (sin Zod): forma, `paso` dentro de la lista y tipos. Devuelve `null` si no cumple.
- `registro-flujos.ts` exporta `REGISTRO_FLUJOS: Record<ContextoAsistente, Flujo<EstadoBase>>`.

### 4.2 Utilidades, formato y reintentos

**Formato** (`services/formato.ts`, idéntico al de la web):

| Función | Regla | Ejemplos |
|---|---|---|
| `formatearDecimal(v, d = 1)` | `String(Math.round(v × 10^d) / 10^d)` | `25.4` → "25.4"; `70` → "70"; `2` → "2" |
| `formatearCantidad(v)` | `formatearDecimal(v, 2)`, separa miles con `,` en la parte entera | `1647.3` → "1,647.3"; `26950` → "26,950"; `2275.63` → "2,275.63" |
| `formatearKcal(v)` | `Math.round(v)` con miles separados por `,` (con signo si es negativo) | `2688` → "2,688"; `717` → "717" |
| `unirTextos(...partes)` | Une con espacio las partes no vacías | — |

**Constantes** (`services/utilidades-flujo.ts`):

- `LETRAS_OPCIONES = ["a","b","c","d","e","f"]`.
- `OPCIONES_SI_NO = ["Sí", "No"]`.
- `ENTRADA_OPCIONES = { tipo: "opciones" }`; `ENTRADA_TEXTO = { tipo: "texto" }`.
- `RUTA_MI_PLAN = "/mi-plan"`; `RUTA_MENU_DEL_DIA = "/menu-del-dia"`. Las acciones de botón son `ir:<ruta>`.
- `exigir(valor)`: si es `null` o `undefined` lanza `ErrorFlujoIncompleto` (500 `INTERNO`, "Al flujo le faltan datos para continuar.").
- `opcionesProteina(pesoKg)`: para `normal`, `alta`, `muy_alta` → `"{letra}) {Nombre} · {formatearDecimal(g/kg)} g/kg ({calcularProteina} g al día)"` con nombres `Normal`, `Alta`, `Muy alta`.

**Reintentos** (`services/respuestas-no-entendidas.ts`):

- `INTENTOS_ANTES_DE_GUIAR = 3`.
- Frases por intento (`noEntendido`), el índice es `min(max(intento, 1), 3) − 1`:
  1. `Perdona, {nombre}, no te entendí.`
  2. `Disculpa, {nombre}, sigo sin entenderte.`
  3. `{nombre}, para seguir necesito una respuesta concreta.`
- `repetirPregunta(estado, pregunta, aviso)`: `intentos + 1`; si `intentos ≥ 3`, la respuesta es `aviso + " " + guía`. Guía: con opciones → `Toca una de las opciones de abajo.`; sin opciones → `Escribe solo el número, por ejemplo: {ejemplo}.`. Devuelve `preguntaFinal = pregunta.texto`, las mismas `opciones` y `entrada`, sin componentes, botones ni efectos, `completado: false`.
- `noEntendido(estado, pregunta, nombre)` = `repetirPregunta` con la frase del intento `estado.intentos + 1`.
- Toda transición que avanza deja `intentos = 0`.
- `conversacionTerminada(estado)`: respuesta `Esta conversación ya terminó.`, `completado: true`, sin efectos.

### 4.3 Flujo `PLAN_CALORICO` (`flujos/flujo-plan-calorico.ts`)

**Estado**

```ts
export interface EstadoPlan {
  flujo: "PLAN_CALORICO";
  paso:
    | "ESPERANDO_PESO" | "ESPERANDO_ALTURA" | "PREGUNTANDO_NIVEL_ACTIVIDAD" | "PREGUNTANDO_BASCULA"
    | "PREGUNTANDO_TIPO_GRASA" | "ESPERANDO_GRASA_PCT" | "ESPERANDO_GRASA_KG"
    | "CONFIRMANDO_GUARDAR_MEDIDAS" | "PREGUNTANDO_OBJETIVO" | "PREGUNTANDO_ALERGIAS"
    | "PREGUNTANDO_NO_ME_GUSTA" | "COMPLETADO";
  intentos: number;
  datos: {
    sexo?: "hombre" | "mujer";
    edad?: number;
    pesoKg?: number;
    tallaCm?: number;
    nivelActividad?: "sedentario" | "ligero" | "moderado" | "muy_activo" | "extra_activo";
    grasa?: { tipo: "porcentaje" | "kilogramos"; valor: number } | null;
    objetivo?: "bajar_5_3m" | "bajar_10_6m" | "bajar_15_12m" | "bajar_25_12m" | "ganar_musculo";
    alergias?: string[];
  };
}
```

`pesoKg`, `tallaCm` y `edad` son enteros.

**Iniciar**

- Sin `ctx.datosIniciales` → `paso: "COMPLETADO"`, `respuesta: "Primero completa tu perfil."`, sin pregunta, `completado: true`, sin efectos. La conversación se guarda igual (completada).
- Con datos → `paso: "ESPERANDO_PESO"`, `datos: { sexo, edad }`, `respuesta: "¡Hola, {nombre}! Soy el asistente de Ambrosía. En 2 minutos calculamos cuántas calorías necesitas al día."` y la pregunta del peso.

`{nombre}` = primera palabra del nombre del cliente (`nombre.trim().split(/\s+/)[0]`).

**Preguntas por paso** (`preguntaFinal`, `opciones`, `entrada`)

| Paso | `preguntaFinal` (textual) | `opciones` | `entrada` | `ejemplo` |
|---|---|---|---|---|
| `ESPERANDO_PESO` | `¿Cuál es tu peso actual? (puedes decir simplemente "70"). Escribe solo un número entero, en kg.` | `[]` | `{ tipo: "numero", decimales: false, minimo: 10, maximo: 200, minimoIncluido: true, maximoIncluido: true }` | `70` |
| `ESPERANDO_ALTURA` | `Ahora, ¿cuál es tu altura? (puedes decir 170). Escribe solo un número entero, en cm.` | `[]` | `{ tipo: "numero", decimales: false, minimo: 10, maximo: 300, minimoIncluido: true, maximoIncluido: true }` | `170` |
| `PREGUNTANDO_NIVEL_ACTIVIDAD` | `¿Cuál es tu nivel de actividad física cotidiana?` + `\n\n` + una línea por factor activo `{letra}) {nombre}: {descripcion}` unidas con `\n` | nombres de los factores activos en orden | `ENTRADA_OPCIONES` | — |
| `PREGUNTANDO_BASCULA` | `¿Tienes báscula inteligente con medición de bioimpedancia?` | `["Sí ✅", "No ❌"]` | `ENTRADA_OPCIONES` | — |
| `PREGUNTANDO_TIPO_GRASA` | `¡Excelente! ¿Tu grasa corporal está en porcentaje o kilogramos?\n\na) Porcentaje (%)\nb) Kilogramos (kg)` | `["Porcentaje (%)", "Kilogramos (kg)"]` | `ENTRADA_OPCIONES` | — |
| `ESPERANDO_GRASA_PCT` | `Perfecto. ¿Cuál es tu porcentaje de grasa corporal? (ej: 25). Escribe un número entero o decimal, por ejemplo 25.0 o 25.5.` | `[]` | `{ tipo: "numero", decimales: true, minimo: 0, maximo: 100, minimoIncluido: false, maximoIncluido: false, avisoRango: "El porcentaje de grasa debe ser mayor que 0 y menor que 100." }` | `25.5` |
| `ESPERANDO_GRASA_KG` | `Perfecto. ¿Cuántos kilogramos de grasa corporal indica tu báscula? (ej: 21 o 21.5). Escribe un número entero o decimal, por ejemplo 21 o 21.5.` | `[]` | `{ tipo: "numero", decimales: true, minimo: 0, maximo: <pesoKg>, minimoIncluido: false, maximoIncluido: false, avisoRango: "La grasa corporal debe ser menor que tu peso ({formatearDecimal(pesoKg)} kg)." }` | `21.5` |
| `PREGUNTANDO_OBJETIVO` | `¿Cuál es tu objetivo de pérdida de peso?` | las 5 opciones de objetivo (abajo) | `ENTRADA_OPCIONES` | — |
| `CONFIRMANDO_GUARDAR_MEDIDAS` | `¿Deseas guardar tus datos?` | `["Sí ✅, guardar mis datos", "No ❌, iniciar nuevamente"]` | `ENTRADA_OPCIONES` | — |
| `PREGUNTANDO_ALERGIAS` | `¿Tienes alguna alergia alimentaria? Escríbelas separadas por comas.` | `["Ninguna", "Maní", "Mariscos", "Leche", "Huevo", "Gluten"]` | `ENTRADA_TEXTO` | — |
| `PREGUNTANDO_NO_ME_GUSTA` | `¿Hay algo que no te guste comer? Lo prepararemos sin eso.` | `["Nada", "Cebolla", "Culantro", "Ají", "Ajo", "Tomate"]` | `ENTRADA_TEXTO` | — |
| `COMPLETADO` | — | `[]` | — | — |

Opciones de objetivo, en el orden de `CLAVES_OBJETIVO`:

1. `a) Perder aproximadamente el 5% de mi peso en 3 meses` → `bajar_5_3m`
2. `b) Perder aproximadamente el 10% de mi peso en 6 meses` → `bajar_10_6m`
3. `c) Perder aproximadamente el 15% de mi peso en 12 meses` → `bajar_15_12m`
4. `d) Perder aproximadamente el 25% de mi peso en 12 meses, con supervisión profesional` → `bajar_25_12m`
5. `e) Recuperar/generar masa muscular, sin centrarnos principalmente en bajar peso` → `ganar_musculo`

**Transiciones**

`elegirSiNo(mensaje, opciones)` = si `detectarOpcionLetra` encuentra una opción → `índice === 0`; si no, `detectarSiNo`.

| Paso | Detección | No entendido | Fuera de rango (`repetirPregunta`) | Siguiente paso · `respuesta` · efectos |
|---|---|---|---|---|
| `ESPERANDO_PESO` | `detectarEnteroEstricto` | `null` | fuera de 10–200 → `El peso debe estar entre 10 y 200 kg.` | `ESPERANDO_ALTURA` · `Perfecto {nombre}, {formatearDecimal(peso)} kg registrado.` |
| `ESPERANDO_ALTURA` | `detectarEnteroEstricto` | `null` | fuera de 10–300 → `La altura debe estar entre 10 y 300 cm.` | `PREGUNTANDO_NIVEL_ACTIVIDAD` · `📊 Tus medidas:\n- Peso: {kg} kg\n- Altura: {cm} cm\n- IMC: {imc}` (formato `formatearDecimal`, IMC de `calculos.calcularImc`) |
| `PREGUNTANDO_NIVEL_ACTIVIDAD` | `detectarOpcionLetra(mensaje, opciones)` → `factores[i].codigo`; si no, `detectarNivelActividad` | ninguna | — | `PREGUNTANDO_BASCULA` · `""` |
| `PREGUNTANDO_BASCULA` | `elegirSiNo` | `null` | — | Sí → `PREGUNTANDO_TIPO_GRASA` · `""`. No → `aResumen` con `grasa: null` |
| `PREGUNTANDO_TIPO_GRASA` | `detectarOpcionLetra` | `null` | — | 0 → `ESPERANDO_GRASA_PCT`; 1 → `ESPERANDO_GRASA_KG` · `""` |
| `ESPERANDO_GRASA_PCT` / `_KG` | `detectarDecimalEstricto` | `null` | `!calculos.esGrasaValida(peso, grasa)` → el `avisoRango` de la entrada | `aResumen` con la grasa |
| `PREGUNTANDO_OBJETIVO` | `detectarOpcionLetra` → `CLAVES_OBJETIVO[i]` | `null` | Objetivo no seguro → `Con ese objetivo comerías {formatearCantidad(calorias)} kcal al día, menos que tu gasto en reposo (GER: {formatearCantidad(ger)} kcal). Elige un objetivo menos exigente.` | `CONFIRMANDO_GUARDAR_MEDIDAS` · `textoResumenObjetivo` |
| `CONFIRMANDO_GUARDAR_MEDIDAS` | `elegirSiNo` | `null` | — | No → `ESPERANDO_PESO` con `datos = { sexo, edad }` · `Empecemos de nuevo.`. Sí → `PREGUNTANDO_ALERGIAS` · `Listo, guardamos tus datos.` · efecto `guardarMedidas` con `previsualizarMedidas(datos, objetivo)` |
| `PREGUNTANDO_ALERGIAS` | `detectarListaIngredientes` | `null` | — | `PREGUNTANDO_NO_ME_GUSTA` con `datos.alergias` · `Lo tendremos en cuenta.` |
| `PREGUNTANDO_NO_ME_GUSTA` | `detectarListaIngredientes` | `null` | — | `completar` |
| `COMPLETADO` | — | — | — | `conversacionTerminada` |

**`aResumen(datos)`**: `medidas = calculos.previsualizarMedidas(datos, null, factor)`. Si `ger_kcal ≤ 0` → vuelve a `ESPERANDO_PESO` con `{ sexo, edad }` y respuesta `Con estas medidas no podemos calcular tu gasto. Revisemos tus datos.`. Si no → `PREGUNTANDO_OBJETIVO` con `textoResumen(medidas)`:

```text
📊 Resumen:
- Peso: {formatearDecimal(peso_kg)} kg
- Altura: {formatearDecimal(altura_cm)} cm
- IMC: {formatearDecimal(imc)}
- Grasa corporal: {formatearDecimal(valor, 2)}%          (solo porcentaje)
- Grasa corporal: {formatearDecimal(valor, 2)} kg        (solo kilogramos)
- Masa libre de grasa: {formatearDecimal(mlg, 2)} kg     (solo con báscula)
- GER: {formatearCantidad(ger_kcal)} kcal/día
- Gasto diario: {formatearCantidad(gasto_diario_kcal)} kcal/día
- Fórmula: {Katch-McArdle | Mifflin-St Jeor}
```

Las anotaciones entre paréntesis no forman parte del texto: indican cuándo aparece la línea.

**`textoResumenObjetivo(medidas)`**:

```text
📊 RESUMEN DE TU OBJETIVO NUTRICIONAL
- Peso real: {formatearCantidad(peso_real_kg)} kg
- Peso ajustado: {formatearCantidad(peso_ajustado_kg)} kg     (solo si IMC > 30)
- IMC: {formatearDecimal(imc)}
- Peso inicial utilizado: {formatearCantidad(peso_inicial_kg)} kg
- Gasto diario total (GDT): {formatearCantidad(gdt_kcal)} kcal/día
- Objetivo: {nombre}
- Peso que se busca perder: {formatearCantidad(perdida_peso_kg)} kg      (si hay periodo)
- Déficit energético total: {formatearCantidad(deficit_total_kcal)} kcal  (si hay periodo)
- Déficit energético diario: {formatearCantidad(deficit_diario_kcal)} kcal (si hay periodo)
- Sin déficit energético: tus calorías objetivo son iguales a tu GDT     (si no hay periodo)
- Calorías objetivo diarias: {formatearCantidad(calorias_objetivo_kcal)} kcal/día

⚠️ Este objetivo debe realizarse bajo supervisión profesional.          (solo perder_25_por_ciento, tras una línea vacía)
```

**`completar(datos, noMeGusta, ctx)`** (`ctx.plan` ya existe porque el efecto `guardarMedidas` se aplicó en un paso anterior):

| Campo | Valor |
|---|---|
| `estado.paso` | `COMPLETADO` |
| `respuesta` | `Listo, {nombre}. Tu IMC es {formatearDecimal(plan.imc)} y tus calorías objetivo son **{formatearKcal(plan.caloriasObjetivoKcal)} kcal** al día: 35 % en el desayuno, 40 % en el almuerzo y 25 % en la cena. Cada día lo ajustamos con tu Control Diario Calórico.` |
| `components` | 1. `resumen_medidas` `{ imc, clasificacion: plan.clasificacionImc, gerKcal: plan.gerKcal, gastoDiarioKcal: plan.gastoTotalBaseKcal }`. 2. `calendario_inteligente` = `calculos.construirCalendario(pesoKg, objetivo, perdida_peso_kg)`. 3. `plan_calorico` `{ metaDiariaKcal: plan.caloriasObjetivoKcal, reparto: [{ comida, porcentaje, hora, kcal }] }` |
| `botones` | `[{ label: "Ver mi plan calórico", action: "ir:/mi-plan" }]` |
| `opciones` | `[]` (sin `preguntaFinal` ni `entrada`) |
| `completado` | `true` |
| `efectos` | `[{ tipo: "reemplazarListasPerfil", alergias: datos.alergias, noMeGusta }]` |

El flujo no pregunta proteína (va en el control) ni número de comidas (siempre 3).

### 4.4 Flujo `CONTROL_DIARIO` (`flujos/flujo-control-diario.ts`)

**Estado**

```ts
export interface EstadoControl {
  flujo: "CONTROL_DIARIO";
  paso:
    | "CONFIRMANDO_CAMBIO" | "PREGUNTANDO_PROTEINA" | "PREGUNTANDO_EJERCICIO_HOY" | "ELIGIENDO_CATEGORIA"
    | "ELIGIENDO_TIPO_EJERCICIO" | "ELIGIENDO_EJERCICIO" | "ESPERANDO_DURACION"
    | "PREGUNTANDO_OTRO_EJERCICIO" | "CONFIRMANDO_EJERCICIOS" | "COMPLETADO";
  intentos: number;
  estrategiaProteina?: "normal" | "alta" | "muy_alta";
  categoria?: "cardio" | "fuerza";
  tipo?: string;
  ejercicioActual?: string;
  ejercicios: { idCatalogo: string; duracionMin: number }[];
}
```

`tipo` ≤ 60 caracteres; `ejercicios` ≤ 5.

**Iniciar**

- Sin `ctx.plan` o sin `ctx.pesoKg` → lanza `ErrorSinPlan` (409 `CONFLICTO`, "Primero calcula tu plan."). No se crea conversación.
- Estado inicial `{ paso: "PREGUNTANDO_PROTEINA", intentos: 0, ejercicios: [] }`.
- Sin control de hoy → `respuesta: "¡Hola, {nombre}! Hagamos tu Control Diario Calórico."` y la pregunta de proteína.
- Con control de hoy → `paso: "CONFIRMANDO_CAMBIO"`, `respuesta: "¡Hola, {nombre}! Hagamos tu Control Diario Calórico. Hoy ya registraste: {resumirActividad(control.ejercicios)}."` y la pregunta `¿Quieres cambiarlo?`.

`resumirEjercicio({ tipo, duracionMin, intensidad }) = "{tipo en minúsculas} · {duracionMin} min · {intensidad}"`. `resumirActividad`: sin ejercicios → `sin ejercicio`; con ejercicios → unidos con ` + `.

**Preguntas por paso** (el flujo de control **no** envía `entrada`, igual que el mock; la web muestra el campo de texto)

| Paso | `preguntaFinal` | `opciones` | `ejemplo` |
|---|---|---|---|
| `CONFIRMANDO_CAMBIO` | `¿Quieres cambiarlo?` | `["Sí", "No"]` | — |
| `PREGUNTANDO_PROTEINA` | `¿Cuál es tu objetivo de proteína?` | `opcionesProteina(ctx.pesoKg)` | — |
| `PREGUNTANDO_EJERCICIO_HOY` | `¿Hoy hiciste o harás ejercicio?` | `["Sí", "No"]` | — |
| `ELIGIENDO_CATEGORIA` | `¿Qué tipo de ejercicio?` | `["a) Cardio", "b) Fuerza", "c) Ninguno"]` | — |
| `ELIGIENDO_TIPO_EJERCICIO` | `¿Qué tipo de cardio?` o `¿Qué tipo de fuerza?` | `"{n}. {tipo}"` de los tipos distintos de la categoría, en orden del catálogo | — |
| `ELIGIENDO_EJERCICIO` | `Elige el ejercicio:` | `"{n}. {nombre}"` de los ejercicios de ese tipo | — |
| `ESPERANDO_DURACION` | `¿Por cuántos minutos?` | `["15", "30", "45", "60", "90"]` | `30` |
| `PREGUNTANDO_OTRO_EJERCICIO` | `¿Deseas añadir otro ejercicio?` | `["Sí", "No"]` | — |
| `CONFIRMANDO_EJERCICIOS` | `¿Guardamos tu control de hoy?` | `["Sí", "No"]` | — |

Con la semilla, cardio da `1. Caminata`, `2. Correr`, `3. Bicicleta`, `4. Natación`, `5. Fútbol`, `6. Baile`; fuerza da `1. Pesas`, `2. Funcional`, `3. Máquinas de cardio`, `4. Clases grupales`. Correr da `1. Correr suave`, `2. Correr moderado`, `3. Correr intenso`.

**Transiciones**

| Paso | Detección | Siguiente · `respuesta` (acuse) · efectos |
|---|---|---|
| `CONFIRMANDO_CAMBIO` | `detectarSiNo` (`null` → no entendido) | Sí, o no hay control → `PREGUNTANDO_PROTEINA` · `""`. No → `terminar(control de hoy)` con `Perfecto, mantenemos tu control de hoy.` y **sin efectos** |
| `PREGUNTANDO_PROTEINA` | `detectarOpcionLetra(mensaje, opciones)` → `["normal","alta","muy_alta"][i]` | `PREGUNTANDO_EJERCICIO_HOY` con `estrategiaProteina` · `Listo.` |
| `PREGUNTANDO_EJERCICIO_HOY` | `detectarSiNo` | Sí → `ELIGIENDO_CATEGORIA` · `""`. No → `guardar([])` |
| `ELIGIENDO_CATEGORIA` | `detectarCategoria` | `ninguno` → si ya hay ejercicios, `CONFIRMANDO_EJERCICIOS`; si no, `guardar([])`. `cardio` / `fuerza` → `ELIGIENDO_TIPO_EJERCICIO` con `categoria` |
| `ELIGIENDO_TIPO_EJERCICIO` | `detectarOpcionLista(mensaje, tipos)` | Si el tipo tiene **un solo** ejercicio → `ESPERANDO_DURACION` con `tipo` y `ejercicioActual`. Si no → `ELIGIENDO_EJERCICIO` con `tipo` |
| `ELIGIENDO_EJERCICIO` | `detectarOpcionLista(mensaje, nombres)` | `ESPERANDO_DURACION` con `ejercicioActual` |
| `ESPERANDO_DURACION` | `detectarDuracion` (`null` → no entendido) | No entero, < 5 o > 300 → `repetirPregunta` con `La duración debe estar entre 5 y 300 minutos.`. Si no, agrega `{ idCatalogo: ejercicioActual, duracionMin }`; con 5 → `CONFIRMANDO_EJERCICIOS` · `Ya registraste 5 ejercicios, el máximo por día.`; con menos → `PREGUNTANDO_OTRO_EJERCICIO` · `Anotado.` |
| `PREGUNTANDO_OTRO_EJERCICIO` | `detectarSiNo` | Sí → `ELIGIENDO_CATEGORIA`; No → `CONFIRMANDO_EJERCICIOS` · `""` |
| `CONFIRMANDO_EJERCICIOS` | `detectarSiNo` | Sí → `guardar(ejercicios)`. No → `PREGUNTANDO_EJERCICIO_HOY` con `ejercicios: []` · `Empecemos de nuevo.` |
| `COMPLETADO` | — | `conversacionTerminada` |

Al entrar a `CONFIRMANDO_EJERCICIOS`, la respuesta es `unirTextos(acuse, "Esto es lo que registraste:")` seguida, en líneas nuevas, de `• {resumirEjercicio} (+{formatearKcal(kcal)} kcal)` por ejercicio, con `kcal = calculos.kcalEjercicio(met, ctx.pesoKg, duracionMin)`.

**`guardar(ejercicios)`**: `control = calculos.previsualizarControl(plan, pesoKg, ejercicios, estrategia, ahora, dia)` y `terminar(control, texto, efectos)`:

| Campo | Valor |
|---|---|
| `estado.paso` | `COMPLETADO` (con los ejercicios guardados) |
| `respuesta` | `Tu gasto total de hoy es **{formatearKcal(gastoTotalHoyKcal)} kcal** y tus calorías objetivo son **{formatearKcal(caloriasObjetivoHoyKcal)} kcal**. Tu almuerzo de hoy: **{formatearKcal(almuerzoHoyKcal)} kcal**.` |
| `components` | `[{ tipo: "control_diario", data: { gastoTotalBaseKcal, kcalActividad, gastoTotalHoyKcal, almuerzoHoyKcal, reparto: [{ comida, porcentaje, hora, kcal }], ejercicios: [{ nombre, duracionMin, kcal }] } }]` |
| `botones` | `[{ label: "Ver menú del día", action: "ir:/menu-del-dia" }]` |
| `completado` | `true` |
| `efectos` | `[{ tipo: "guardarControl", estrategiaProteina, ejercicios }]` |

El servidor recalcula el control al aplicar el efecto (SPEC 10); los números del mensaje y los guardados coinciden porque usan las mismas funciones y el mismo contexto.

### 4.5 Detección (`services/deteccion/`, funciones puras)

**`normalizar.ts`**

```ts
export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/(\d)[.,](\d)/g, "$1.$2")
    .replace(/\p{Extended_Pictographic}/gu, " ")
    .replace(/[¡!¿?,;:"'()]/g, " ")
    .replace(/\.(?!\d)|(?<!\d)\./g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function palabrasDe(texto: string): string[] {
  const limpio = normalizarTexto(texto);
  return limpio === "" ? [] : limpio.split(" ");
}
```

**`detectar-numero-estricto.ts`**: `detectarEnteroEstricto` acepta solo `/^\d+$/` (tras `trim`); `detectarDecimalEstricto` solo `/^\d+(?:\.\d+)?$/`. Peso y altura usan el entero estricto: `70 kilos`, `70.5`, `setenta` y `70kg` **no** se entienden. La grasa usa el decimal estricto: `25%`, `21kilos`, `25,5` y `mucho` no se entienden.

**`detectar-respuestas.ts`**

- `detectarSiNo(texto)`: normaliza; `true` si está en `AFIRMACIONES`, `false` si está en `NEGACIONES`, si no `null`.
  - `AFIRMACIONES`: `si`, `s`, `ok`, `okay`, `claro`, `dale`, `correcto`, `afirmativo`, `por supuesto`, `sip`, `si claro`, `claro que si`, `de acuerdo`, `listo`, `exacto`, `asi es`, `si por favor`, `si gracias`, `yes`.
  - `NEGACIONES`: `no`, `n`, `nop`, `nope`, `negativo`, `para nada`, `no gracias`, `nel`, `todavia no`, `aun no`.
- `detectarNivelActividad(texto)`: normaliza; si coincide `/^(?:opcion\s+|la\s+)?([a-e])$/` devuelve el nivel por índice en el orden fijo `sedentario, ligero, moderado, muy_activo, extra_activo`; si no, recorre en orden `[/\bextra\b/ → extra_activo, /\bmuy activ[oa]\b/ → muy_activo, /\bsedentari[oa]\b/ → sedentario, /\b(liger[oa]|leve)\b/ → ligero, /\bmoderad[oa]\b/ → moderado]` y devuelve el primero que coincide; si no, `null`.
- `detectarSexo` **no se porta**: los flujos de v1 toman el sexo del perfil.

**`detectar-opciones.ts`**

- Constantes: `PATRON_LETRA = /^(?:opcion\s+|la\s+|letra\s+)?([a-z])$/`, `PREFIJO_LETRA = /^[a-z]\)\s*/i`, `PREFIJO_NUMERO = /^\d+\s+/`, `LARGO_MINIMO_LETRA = 4`, `LARGO_MINIMO_LISTA = 3`.
- `ORDINALES`: primera/primero 1, segunda/segundo 2, tercera/tercero 3, cuarta/cuarto 4, quinta/quinto 5, sexta/sexto 6.
- `ARTICULOS`: `la`, `el`, `opcion`, `numero`, `nro`.
- `detectarOpcionLetra(texto, opciones)`:
  1. Si el texto normalizado cumple `PATRON_LETRA` → índice de la letra si `< opciones.length`, si no `null`.
  2. Compara con cada opción sin el prefijo `x) ` normalizada, y con la opción completa normalizada: coincidencia exacta → ese índice.
  3. Si el texto tiene menos de 4 caracteres → `null`.
  4. Si el texto está contenido en **exactamente una** opción (sin prefijo) → ese índice; si no, `null`.
- `detectarOpcionLista(texto, etiquetas)`:
  1. Quita las palabras de `ARTICULOS`. Si queda **una** palabra: número de 1–2 cifras, ordinal o `palabrasANumero` → posición. Si la posición está en `1..n` → `posición − 1`; si no, `null`.
  2. Quita el prefijo `n ` (`PREFIJO_NUMERO`) y busca coincidencia exacta con las etiquetas normalizadas.
  3. Con menos de 3 caracteres → `null`.
  4. Coincidencia única por inclusión en cualquier sentido (`etiqueta.includes(texto) || texto.includes(etiqueta)`) → índice; si no, `null`.
- `detectarCategoria(texto)`: patrones sobre el texto normalizado; devuelve la categoría solo si coincide **exactamente un** patrón:
  - `cardio`: `/^(?:opcion\s+|la\s+)?a$|\bcardio\b/`
  - `fuerza`: `/^(?:opcion\s+|la\s+)?b$|\b(fuerza|pesas|gimnasio|gym)\b/`
  - `ninguno`: `/^(?:opcion\s+|la\s+)?c$|\b(ningun[oa]?|nada)\b|^no$/`

**`numeros-en-palabras.ts` · `palabrasANumero(texto)`** (rango 0–399, admite "y medio")

- Unidades: `cero 0`, `un/uno/una 1`, `dos 2`, `tres 3`, `cuatro 4`, `cinco 5`, `seis 6`, `siete 7`, `ocho 8`, `nueve 9`.
- Especiales: `diez 10`, `once 11`, `doce 12`, `trece 13`, `catorce 14`, `quince 15`, `dieciseis 16`, `diecisiete 17`, `dieciocho 18`, `diecinueve 19`, `veinte 20`, `veintiun/veintiuno/veintiuna 21`, `veintidos 22`, `veintitres 23`, `veinticuatro 24`, `veinticinco 25`, `veintiseis 26`, `veintisiete 27`, `veintiocho 28`, `veintinueve 29`.
- Decenas: `treinta 30`, `cuarenta 40`, `cincuenta 50`, `sesenta 60`, `setenta 70`, `ochenta 80`, `noventa 90`.
- Centenas: `cien/ciento 100`, `doscientos/doscientas 200`, `trescientos/trescientas 300`.
- Algoritmo (sobre `palabrasDe(texto)`), con niveles `inicio 4 > centena 3 > decena 2 > unidad 1`:
  - `y` seguido de `medio`/`media` como **últimas** palabras y con algún número antes → suma 0.5 y termina.
  - Otro `y` solo es válido si el nivel actual es decena y la siguiente palabra es una unidad; si no → `null`.
  - Centena solo si nivel > centena; decena solo si nivel > decena; especial solo si nivel > decena (deja nivel unidad); unidad solo si nivel > unidad y, si el nivel es decena, la palabra anterior debe ser `y`.
  - Palabra desconocida → `null`. Sin ninguna palabra numérica → `null`.
- Ejemplos: `setenta` 70, `cincuenta y tres` 53, `ochenta y cinco y medio` 85.5, `ciento ochenta` 180, `ciento cinco` 105, `veinticinco` 25, `doscientos` 200, `quince` 15. `null`: `""`, `uno setenta`, `y medio`, `setenta cinco`, `ochenta y`, `cien doscientos`, `abc`, `veinte y cinco`, `treinta cuarenta`, `quince tres`, `dos tres`, `diez veinte`.

**`detectar-duracion.ts` · `detectarDuracion(texto)`** (minutos o `null`), en este orden sobre el texto normalizado:

```ts
const HORA_Y_MEDIA = /^(?:una\s+)?hora\s+y\s+media$/;
const MEDIA_HORA = /^media\s+hora$/;
const CIFRAS_HORAS = /^(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hora|horas)(?:\s*(?:y\s*)?(\d+)\s*(?:m|min|minutos)?)?$/;
const PALABRAS_HORAS = /^(.+?)\s+horas?(?:\s+y\s+(media|cuarto))?$/;
const CIFRAS_MINUTOS = /^(\d+)\s*(?:m|min|mins|minuto|minutos)?$/;
const PALABRAS_MINUTOS = /^(.+?)(?:\s+(?:min|minutos?))?$/;
const MINUTOS_FRACCION = { media: 30, cuarto: 15 } as const;
```

1. `HORA_Y_MEDIA` → 90. 2. `MEDIA_HORA` → 30. 3. `CIFRAS_HORAS` → `Math.round(horas × 60 + minutos)`. 4. `PALABRAS_HORAS` → `palabrasANumero(grupo1) × 60 + fracción` (`null` si no es número). 5. `CIFRAS_MINUTOS` → minutos. 6. `PALABRAS_MINUTOS` → `palabrasANumero(grupo1)`.

Ejemplos: `30` 30, `media hora` 30, `1 h` 60, `una hora` 60, `una hora y media` 90, `hora y media` 90, `dos horas y cuarto` 135, `90 min` 90, `1h30` 90, `1.5 horas` 90, `treinta minutos` 30, `1.25 horas` 75. `null`: `mucho`, `abc horas`, `-5`, `""`.

**`detectar-lista-ingredientes.ts` · `detectarListaIngredientes(texto)`** (lista o `null`)

- `NINGUNO`: `ninguna`, `ninguno`, `ningun`, `nada`, `no`, `no tengo`, `nada en especial`, `ninguna alergia`, `me gusta todo`, `como de todo` → `[]` (se compara el texto normalizado).
- Separadores: `/\s*(?:,|;|\/|\s+y\s+|\s+e\s+|\s+ni\s+)\s*/i` sobre el texto **sin normalizar**; se recortan y se quitan vacíos.
- 0 partes o más de 20 → `null`. Una parte que no cumple el nombre de ingrediente (2–40 caracteres, `^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?:[ -]+[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*$`) → `null`.
- Sin duplicados por `claveIngrediente`; cada nombre con `normalizarNombreIngrediente` (espacios colapsados, minúsculas y primera letra mayúscula).
- Ejemplos: `maní y mariscos` → `["Maní","Mariscos"]`; `Leche, huevo; gluten` → `["Leche","Huevo","Gluten"]`; `cebolla ni ajo` → `["Cebolla","Ajo"]`; `maní, MANI` → `["Maní"]`; `ninguna` / `Nada` → `[]`. `null`: `123`, `<b>`, `,`, una lista de 21.

`PATRON_NOMBRE_INGREDIENTE`, `normalizarNombreIngrediente` y `claveIngrediente` se ubican en `src/shared/domain/texto/nombre-ingrediente.ts` para que los compartan `clientes` (SPEC 09) y `asistente` sin importarse entre módulos.

### 4.6 Entidad `Conversacion` (`entities/conversacion.ts`)

| Método | Regla |
|---|---|
| `static iniciar({ id, clienteId, contexto, resultado, ahora })` | `abierta: true`, `completada: resultado.completado`, `mensajes: 0`, `version: 0` |
| `recibirMensaje()` | Si `!abierta` → `ErrorConversacionInexistente`. Si `completada` → `ErrorConversacionTerminada`. Si `mensajes ≥ 60` → `ErrorLimiteMensajes` |
| `aplicarResultado(resultado, ahora)` | Cambia `estado`, `completada`, `mensajes + 1` |
| `cerrar(ahora)` | `abierta: false` (idempotente) |

Constantes: `MAXIMO_MENSAJES_POR_CONVERSACION = 60`, `MAXIMO_CONVERSACIONES_GUARDADAS = 10`, `LONGITUD_MAXIMA_MENSAJE_CHAT = 500`, `LONGITUD_MAXIMA_RESPUESTA_CHAT = 2000`, `MAXIMO_OPCIONES_CHAT = 12`, `LONGITUD_MAXIMA_OPCION_CHAT = 120`.

### 4.7 Errores (textos de `textos-asistente.ts`)

| Clase | `codigo` | HTTP | Mensaje |
|---|---|---|---|
| `ErrorConversacionInexistente` | `NO_ENCONTRADO` | 404 | No encontramos esta conversación. |
| `ErrorConversacionTerminada` | `CONFLICTO` | 409 | Esta conversación ya terminó. |
| `ErrorConversacionCambiada` | `CONFLICTO` | 409 | La conversación cambió en otra pestaña. Vuelve a intentarlo. |
| `ErrorSinPlan` | `CONFLICTO` | 409 | Primero calcula tu plan. |
| `ErrorLimiteMensajes` | `REGLA_NEGOCIO` | 422 | Llegamos al máximo de mensajes. Cierra y vuelve a empezar. |
| `ErrorEstadoCorrupto` | `INTERNO` | 500 | El estado guardado de la conversación no es válido. |
| `ErrorFlujoIncompleto` | `INTERNO` | 500 | Al flujo le faltan datos para continuar. |
| `ErrorRespuestaInvalida` | `INTERNO` | 500 | El asistente armó una respuesta inválida. |

Los 500 se registran en el log con el `id` de la conversación (sin el mensaje del cliente). Por la regla del filtro global (SPEC 02), al cliente le llega el mensaje genérico de `INTERNO`.

### 4.8 Eventos

Ninguno propio. Los efectos producen `plan.actualizado` a través de `nutricion` (SPEC 10).

**Consume** `clientes.cliente_suprimido` (SPEC 09 §5.1) con `manejadorIdempotente("asistente.suprimir_cliente", …)`: `DELETE conversaciones WHERE cliente_id = $1`. Prueba de integración: Carlos con 2 conversaciones → 0 después del evento.

## 5 · Casos de uso (`application/use-cases/`)

Puertos que reciben:

| Puerto | Símbolo | Origen |
|---|---|---|
| `RepositorioConversaciones` | `REPOSITORIO_CONVERSACIONES` | propio |
| `ConsultaNutricion` | `CONSULTA_NUTRICION` | SPEC 10 |
| `ComandosNutricion` | `COMANDOS_NUTRICION` | SPEC 10 |
| `CalculosNutricionales` | `CALCULOS_NUTRICIONALES` | adaptador propio sobre `CALCULADORA_NUTRICIONAL` (SPEC 10) |
| `ConsultaClientes` | `CONSULTA_CLIENTES` | SPEC 09: `paraAsistente(clienteId): { nombre, datosIniciales: { anioNacimiento, sexo, edad } \| null } \| null` |
| `ComandosClientes` | `COMANDOS_CLIENTES` | SPEC 09: `reemplazarListas(clienteId, { alergias, noMeGusta }, tx)` |
| `RELOJ`, `GENERADOR_ID`, `UNIDAD_DE_TRABAJO` | — | SPEC 02 |

**`ConstruirContexto`** (servicio de aplicación compartido por los casos de uso): con `Promise.all` lee `paraAsistente`, `obtenerPlan`, `pesoActualKg`, `obtenerControlDeHoy`, `factoresActivos` y `catalogoEjercicios`. `edad = reloj.anioLima() − anioNacimiento`. `dia = reloj.hoyLima()`. Devuelve `ContextoFlujo`.

**`AplicarEfectos(efectos, clienteId, tx)`**: en orden, sin paralelismo:

| Efecto | Llamada |
|---|---|
| `guardarMedidas` | `comandosNutricion.guardarMedidasDesdeChat(clienteId, medidas, tx)` |
| `reemplazarListasPerfil` | `comandosClientes.reemplazarListas(clienteId, { alergias, noMeGusta }, tx)` |
| `guardarControl` | `comandosNutricion.guardarControlDesdeChat(clienteId, { estrategiaProteina, ejercicios }, tx)` |

| Caso de uso | Entrada | Pasos | Errores |
|---|---|---|---|
| `IniciarConversacionUseCase` | `{ actor, contexto, clientTime }` | 1. `clientTime` ya validado; **se ignora** (el día sale del `Reloj`). 2. `ctx = ConstruirContexto`. 3. `resultado = REGISTRO_FLUJOS[contexto].iniciar(ctx)` (puede lanzar 409 en control). 4. En una transacción: `AplicarEfectos`; inserta la conversación (`id` UUID v7); recorta a 10 (§7.1). 5. Presenta el `MensajeResponseDto` y lo valida (§6.3) | 409, 500 |
| `ProcesarMensajeUseCase` | `{ actor, sessionId, mensaje, clientTime }` | En una transacción: 1. Lee la conversación por `id` **y** `cliente_id` del actor → 404 si no existe, es de otro o está cerrada. 2. `recibirMensaje()` → 409 / 422. 3. `estado = flujo.leerEstado(json)` → 500 si es `null`. 4. `ctx = ConstruirContexto`. 5. `resultado = flujo.paso(estado, mensaje, ctx)`. 6. `AplicarEfectos` con la misma `tx`. 7. `UPDATE conversaciones SET estado, completada, mensajes = mensajes + 1, version = version + 1, actualizada_en WHERE id = ? AND version = ?`; 0 filas → `ErrorConversacionCambiada` (409) y se revierte todo, efectos incluidos. 8. Presenta y valida | 404, 409, 422, 500 |
| `CerrarConversacionUseCase` | `{ actor, sessionId }` | Lee por `id` y `cliente_id` → 404 si no existe. Marca `abierta = false`, `version + 1`. Cerrar una ya cerrada responde igual (204) | 404 |

El `estado` que envía el cliente en `/chat/message` **no se usa**: el caso de uso ni lo recibe.

## 6 · Endpoints

Todos con `@Roles("cliente")`, CSRF de doble envío y throttle propio `chat` de **30 por minuto por cliente** (suma de `init` y `message`; `close` usa el general). Prefijo `/api/v1`. JSON en `snake_case` donde el contrato lo pide (excepción heredada de Metabolica, cerebro §3.5).

| Método | Ruta | Entrada | Salida | Éxito |
|---|---|---|---|---|
| `POST` | `/chat/init` | `IniciarChatDto` | `MensajeResponseDto` | 200 |
| `POST` | `/chat/message` | `EnviarMensajeChatDto` | `MensajeResponseDto` | 200 |
| `POST` | `/chat/sessions/{id}/close` | — | sin cuerpo | 204 |

### 6.1 Entrada (`asistente.contrato.ts`)

**`IniciarChatDto`**

| Campo | Tipo y límites |
|---|---|
| `contexto` | `"PLAN_CALORICO" \| "CONTROL_DIARIO"` |
| `clientTime` | string con `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}-05:00$` (mensaje: "Usa la hora de Lima en ISO (-05:00).") |

**`EnviarMensajeChatDto`**

| Campo | Tipo y límites |
|---|---|
| `session_id` | `^[a-z0-9-]{1,64}$` |
| `mensaje` | string recortado, 1–500 caracteres, sin caracteres de control (salvo espacio) |
| `estado` | objeto JSON (`@IsObject()`); se valida su forma y **se ignora** |
| `clientTime` | igual que en `IniciarChatDto` |

**Parámetro de ruta** `id` de `close`: `^[a-z0-9-]{1,64}$` (si no cumple → 422, por ejemplo `../etc`).

### 6.2 Salida `MensajeResponseDto`

| Campo | Tipo y límites | Siempre |
|---|---|---|
| `session_id` | `^[a-z0-9-]{1,64}$` | sí |
| `respuesta` | string ≤ 2000 (puede ser `""`) | sí |
| `preguntaFinal` | string ≤ 500 | solo si no está vacía |
| `flujo` | `"PLAN_CALORICO" \| "CONTROL_DIARIO"` | sí |
| `estado` | objeto: el estado **del servidor** tras el paso | sí |
| `opciones` | ≤ 12 strings recortados de 1–120 | sí (puede ser `[]`) |
| `entrada` | `{ tipo: "texto" }` \| `{ tipo: "opciones" }` \| `{ tipo: "numero", decimales: boolean, minimo: number, maximo: number, minimoIncluido: boolean, maximoIncluido: boolean, avisoRango?: string 1–200 }` | solo si el paso la define |
| `completado` | boolean | sí |
| `components` | ≤ 10 `{ tipo: string 1–40, data }` | sí (puede ser `[]`) |
| `botones` | ≤ 4 `{ label: string 1–60, action: string 1–200 }` | sí (puede ser `[]`) |

**Componentes** (`data` según `tipo`):

| `tipo` | `data` |
|---|---|
| `datos_paciente` | `{ sexo, edad: 14–100, pesoKg: 10–200, alturaCm: 10–300 }` (reservado; v1 no lo emite) |
| `resumen_medidas` | `{ imc: > 0, clasificacion: bajo_peso \| normal \| sobrepeso \| obesidad, gerKcal: Kcal, gastoDiarioKcal: Kcal }` |
| `calendario_inteligente` | `{ objetivo: string 1–80, pesoActualKg: 10–200, pesoMetaKg: > 0 ≤ 400, semanas: 2–12 × { semana: entero 0–104, pesoKg: > 0 } }` |
| `plan_calorico` | `{ metaDiariaKcal: Kcal, reparto: 3 × { comida, porcentaje: entero 1–100, hora: HH:mm, kcal: Kcal } }` |
| `control_diario` | `{ gastoTotalBaseKcal, kcalActividad, gastoTotalHoyKcal, almuerzoHoyKcal: Kcal, reparto: 3 × { comida, porcentaje, hora, kcal }, ejercicios: ≤ 5 × { nombre: 1–60, duracionMin: entero 1–600, kcal: Kcal } }` |

El presentador valida la salida completa con estos límites (validador propio en `infrastructure/http/mensaje-response.presenter.ts`). Si algo no cumple → `ErrorRespuestaInvalida` (500).

### 6.3 Errores por endpoint

| Endpoint | HTTP | `codigo` | Cuándo |
|---|---|---|---|
| todos | 401 | `NO_AUTENTICADO` / `TOKEN_VENCIDO` | Sin sesión |
| todos | 403 | `SIN_PERMISO` / `CSRF_INVALIDO` | Rol de equipo o CSRF |
| `init`, `message` | 429 | `DEMASIADOS_INTENTOS` | Más de 30 en un minuto (`campos.reintentarEn`) |
| `init` | 422 | `VALIDACION` | `contexto` desconocido (`DESPENSA`), `clientTime` mal escrito (`ayer`) |
| `init` | 409 | `CONFLICTO` | `CONTROL_DIARIO` sin plan o sin peso: "Primero calcula tu plan." |
| `message` | 422 | `VALIDACION` | `mensaje` vacío o de 501+, `session_id` inválido, `estado` no objeto, `clientTime` mal escrito |
| `message` | 404 | `NO_ENCONTRADO` | "No encontramos esta conversación." (inexistente, ajena o cerrada) |
| `message` | 409 | `CONFLICTO` | "Esta conversación ya terminó." o "La conversación cambió en otra pestaña. Vuelve a intentarlo." |
| `message` | 422 | `REGLA_NEGOCIO` | "Llegamos al máximo de mensajes. Cierra y vuelve a empezar." |
| `message` | 422 / 409 | de `nutricion` | Si un efecto falla (no debería: el flujo ya validó). Se revierte el paso |
| `init`, `message` | 500 | `INTERNO` | Estado corrupto, flujo incompleto o respuesta inválida |
| `close` | 422 | `VALIDACION` | `id` con otro formato |
| `close` | 404 | `NO_ENCONTRADO` | "No encontramos esta conversación." |

## 7 · Infraestructura

### 7.1 `PrismaConversacionesRepository`

- `obtenerDelCliente(id, clienteId, tx)`:
  ```ts
  tx.conversacion.findFirst({
    where: { id, clienteId },
    select: { id: true, contexto: true, estado: true, abierta: true, completada: true, mensajes: true, version: true },
  })
  ```
- `insertar(conversacion, tx)`: `create` con todas las columnas.
- `actualizarSiVersion(conversacion, versionLeida, tx)`: `updateMany({ where: { id, version: versionLeida }, data: { estado, completada, abierta, mensajes, version: { increment: 1 } } })` y devuelve `count`.
- `recortar(clienteId, maximo, tx)`:
  ```ts
  tx.$executeRaw`
    DELETE FROM conversaciones
    WHERE cliente_id = ${clienteId}::uuid
      AND id NOT IN (
        SELECT id FROM conversaciones
        WHERE cliente_id = ${clienteId}::uuid
        ORDER BY actualizada_en DESC, creada_en DESC
        LIMIT ${maximo}
      )`
  ```
  Usa el índice `(cliente_id, actualizada_en DESC)`. Se llama en cada `init`, después del `insert`.

### 7.2 Adaptadores

- `CalculosNutricionalesAdapter` (`infrastructure/adapters/calculos-nutricionales.adapter.ts`): implementa el puerto de dominio delegando en `CALCULADORA_NUTRICIONAL` y copiando los resultados a las interfaces del asistente.
- `mensaje-response.presenter.ts`: `ResultadoPaso` → `MensajeResponseDto`. Omite `preguntaFinal` vacía y `entrada` ausente; siempre incluye `opciones`, `completado`, `components` y `botones`.

### 7.3 Transacción compartida entre módulos (ajuste en `shared`)

Un paso del chat escribe en `conversaciones` (asistente), `registros_nutricionales`, `objetivos_nutricionales`, `planes_caloricos`, `controles_diarios`, `controles_ejercicios`, `eventos_outbox` (nutrición) y `clientes` (listas). Todo va en **una** transacción.

`PrismaUnidadDeTrabajo` ya lo resuelve (SPEC 02 §5 y §6.1):

- Guarda la `tx` activa en un `AsyncLocalStorage`.
- Si `ejecutar(fn)` se llama dentro de otra transacción, **reutiliza** la `tx` actual (sin abrir otra ni un savepoint) y llama `fn(tx)`.
- Si no hay transacción, abre una como antes (`ReadCommitted`, 10 s).

Con esto los casos de uso de `nutricion` y `clientes` siguen llamando `unidadDeTrabajo.ejecutar` y, llamados desde el chat, se unen a la transacción del paso. El parámetro `tx` de `ComandosNutricion` y `ComandosClientes` se mantiene explícito para que se vea en la firma (puertos de comando, SPEC 02 §5.1). La prueba de la transacción anidada está en la SPEC 02 §10.

### 7.4 Throttle por cliente

- `ThrottlerModule` con un segundo almacén con nombre `chat`: `{ ttl: 60_000, limit: 30 }`.
- `GuardThrottleCliente` (extiende `ThrottlerGuard`) con `getTracker` = `actor.id` (cae a la IP solo si no hay actor, lo que no ocurre porque el guard JWT va antes).
- `@Throttle({ chat: { limit: 30, ttl: 60_000 } })` en `init` y `message`; `@SkipThrottle({ chat: true })` en `close`.

### 7.5 Controlador (`infrastructure/http/chat.controller.ts`)

- `@Controller("chat")`, `@Roles("cliente")`.
- `POST init` → `IniciarChatDto` → `IniciarConversacionUseCase` → presentador. `@HttpCode(200)`.
- `POST message` → `EnviarMensajeChatDto` (clase con `@Expose({ name: "session_id" })` para mapear a `sessionId`) → `ProcesarMensajeUseCase`. `@HttpCode(200)`.
- `POST sessions/:id/close` → `ParamIdDto` → `CerrarConversacionUseCase`. `@HttpCode(204)`.
- No registra en el log el cuerpo de las peticiones (contiene datos de salud).

### 7.6 Módulo Nest

`asistente.module.ts` importa `NutricionLecturaModule`, `NutricionModule` (por `COMANDOS_NUTRICION`), `ClientesModule` (por `CONSULTA_CLIENTES` y `COMANDOS_CLIENTES`) y los módulos compartidos. Registra los casos de uso con `useFactory`. No exporta nada.

### 7.7 Caché y colas

- Sin caché propia. Los catálogos de factores y ejercicios ya vienen cacheados de `nutricion`.
- Sin trabajos de cola: cada paso es una transacción corta (< 100 ms).

## 8 · Rendimiento (guía de 31 puntos)

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 13 | Streaming de IA | **No aplica**: reglas deterministas, respuesta completa en < 100 ms. La web ya revela el texto de forma progresiva (`useTextoProgresivo`) | — |
| 16 | Paralelo | `ConstruirContexto` con `Promise.all` (6 lecturas independientes) | Traza: las lecturas se solapan |
| 10 | Caché | Factores y ejercicios desde la caché de `nutricion` | Prueba: 20 mensajes no leen `factores_actividad` |
| 17 | Índices | `conversaciones (cliente_id, actualizada_en DESC)` para el recorte | `EXPLAIN ANALYZE` del `DELETE` en la SPEC 18 |
| 24 | Columnas necesarias | `select` de §7.1 | Revisión |
| 12 | Tiempos límite | Interceptor de 15 s (SPEC 02); `statement_timeout` en la transacción | — |
| 18 | Trazas | Span por paso con `contexto` y `paso` como atributos (sin el mensaje) | Jaeger local |

## 9 · Seguridad

- Rol `cliente`; anti-IDOR: toda lectura filtra por `id` **y** `cliente_id`. Una conversación ajena responde 404, nunca 403.
- Estado autoritativo en la base: el `estado` del cliente se ignora (prueba "estado manipulado").
- Concurrencia optimista: dos pestañas que responden a la vez no pueden duplicar efectos; la segunda recibe 409 y su transacción se revierte.
- Límites: 500 caracteres por mensaje, 60 mensajes por conversación, 10 conversaciones por cliente, 30 mensajes por minuto.
- `clientTime` se valida (formato de Lima) y se ignora: el día lo decide el `Reloj` del servidor.
- Peso y altura solo como enteros estrictos; grasa solo como decimal estricto.
- Los mensajes del cliente no se guardan ni se registran en logs (datos de salud, Ley N.° 29733). Solo quedan el estado del flujo y los datos que el flujo guarda a propósito (medidas, control, listas).
- La lista de alergias y "no me gusta" solo admite nombres con letras, espacios y guiones (2–40 caracteres): un `<b>` no pasa.
- Los efectos usan los mismos casos de uso de `nutricion` que la API, así que el chat no puede saltarse ninguna validación (por ejemplo, el control solo de hoy).

## 10 · Uso en las webs

La conexión real se hace en la SPEC 19.

| Endpoint | Archivo de `ambrosia-frontend` que lo consumirá | `// TODO:` que se resuelve |
|---|---|---|
| `POST /chat/init`, `POST /chat/message`, `POST /chat/sessions/{id}/close` | `src/modulos/asistente-chat/infraestructura/http/servicio-asistente-http.ts` (nuevo, SPEC 19), con el mismo `mappers/mapeador-respuesta.ts` | `src/modulos/asistente-chat/infraestructura/fabrica-servicio-asistente.ts:5` — "API del asistente chat pendiente. Cuando exista, devolver crearServicioAsistenteHttp() (POST /chat/init, /chat/message, /chat/sessions/{id}/close) si USAR_MOCKS es false. Mientras tanto se simula siempre y las conversaciones viven solo en memoria (se pierden al recargar)." |
| (simulación) | `src/modulos/asistente-chat/infraestructura/mocks/servicio-asistente-mock.ts` | `src/modulos/asistente-chat/infraestructura/mocks/servicio-asistente-mock.ts:16` — "simulación temporal del API del asistente chat (incluye el chat de control diario) hasta que exista el backend." Se elimina con `mock-server` en la SPEC 19 |
| Persistencia de conversaciones | Tabla `conversaciones` | `src/mock-server/db.ts:173` y `:178` (compartidos con la SPEC 10) |
| Efecto `guardarMedidas` | `ComandosNutricion` dentro de la transacción | `src/mock-server/asistente/motor-flujos.ts:57` (compartido con la SPEC 10) |

**Sin cambios de contrato** en `asistente.contrato.ts`. El campo `estado` del request sigue existiendo para compatibilidad; la web puede seguir enviándolo.

## 11 · Pruebas

### 11.1 Unitarias de detección

Todas las de `ambrosia-frontend/src/mock-server/tests/asistente/deteccion.test.ts`, con los mismos casos:

- `normalizarTexto("  ¡Sí,   CLARO!  ")` → `si claro`; `normalizarTexto("85,5 kg.")` → `85.5 kg`.
- `palabrasANumero`: los 8 casos válidos y los 12 `null` de §4.5.
- `detectarSiNo`: `sí`/`si`/`ok`/`Claro` → true; `no`/`nop`/`No, gracias` → false; `no sé`/`tal vez`/`""` → null.
- `detectarNivelActividad`: `a` sedentario, `la c` moderado, `e` extra_activo, `a) Sedentario` sedentario, `ligera` ligero, `muy activo`, `extra activo`, `moderado`; `f`/`activo`/`no sé` → null.
- `detectarOpcionLetra` con `["a) Porcentaje (%)", "b) Kilogramos (kg)"]`: `b` 1, `opción a` 0, `a) Porcentaje (%)` 0, `kilogramos` 1, `porcen` 0; `c`, `kg` → null; `bajar` con `["a) Bajar 5 %","b) Bajar 10 %"]` → null.
- `detectarOpcionLista` con `["Caminata","Correr","Bicicleta","Natación"]`: `2` 1, `bicicleta` 2, `la segunda` 1, `la opción 3` 2, `cuatro` 3, `1. Caminata` 0, `natacion` 3, `corr` 1; `9`, `la séptima`, `xx`, `ca`, `pesas` → null.
- `detectarCategoria`: `a`/`Cardio` cardio; `b) Fuerza`/`pesas` fuerza; `c`/`ninguno`/`no` ninguno; `yoga`, `cardio y fuerza` → null.
- `detectarDuracion` y `detectarListaIngredientes`: los ejemplos de §4.5.

### 11.2 Unitarias de flujos (con `CalculosNutricionales` real sobre las funciones de la SPEC 10)

**PLAN_CALORICO** (`ctx`: nombre "Cristhian", hombre, 40 años, sin plan):

- Inicio: respuesta con "Cristhian", `ESPERANDO_PESO`, pregunta y `entrada` exactas de §4.3. Sin datos iniciales: `completado: true` y "Primero completa tu perfil.".
- `70` → "Perfecto Cristhian, 70 kg registrado."; `166` → "📊 Tus medidas:\n- Peso: 70 kg\n- Altura: 166 cm\n- IMC: 25.4" y la pregunta de actividad con las 5 líneas `a)`…`e)`; `opciones` = los 5 nombres.
- Con báscula, porcentaje `25.5`: resumen con "Grasa corporal: 25.5%", "Masa libre de grasa: 52.15 kg", "GER: 1,647.3 kcal/día", "Gasto diario: 2,265.04 kcal/día", "Fórmula: Katch-McArdle".
- Con kilogramos `17.5`: `entrada.maximo 70` y `avisoRango` "La grasa corporal debe ser menor que tu peso (70 kg)."; "GER: 1,655 kcal/día", "Gasto diario: 2,275.63 kcal/día".
- Sin báscula: "GER: 1,542.5 kcal/día", "Gasto diario: 2,120.94 kcal/día", "Fórmula: Mifflin-St Jeor".
- Objetivo `a` tras 17.5 kg: el resumen de objetivo completo (peso real 70, IMC 25.4, inicial 70, GDT 2,275.63, pérdida 3.5, déficit total 26,950, diario 299.44, calorías 1,976.19); objetivo `d` → 1,906.45 y la línea de supervisión; objetivo `e` → "Sin déficit…" y 2,275.63.
- IMC > 30 (`100`, `165`, sedentario, sin báscula, `a`): "Peso ajustado: 60.61 kg", "IMC: 36.7", "Peso inicial utilizado: 60.61 kg", "Peso que se busca perder: 3.03 kg".
- No seguro (`70`, `166`, sedentario, sin báscula, `d`): sigue en `PREGUNTANDO_OBJETIVO` con "Con ese objetivo comerías 1,481.82 kcal al día, menos que tu gasto en reposo (GER: 1,542.5 kcal). Elige un objetivo menos exigente.".
- `Sí ✅, guardar mis datos`: **un** efecto `guardarMedidas` con el `MedidasDto` completo (GER 1655, GDT 2275.63, objetivo `perder_5_por_ciento` 1976.19, `comidas_por_dia 3`), respuesta "Listo, guardamos tus datos.", `entrada: { tipo: "texto" }`.
- `No ❌, iniciar nuevamente`: vuelve a `ESPERANDO_PESO` con solo `{ sexo, edad }`, "Empecemos de nuevo.", sin efectos.
- Final (`Maní`, `Cebolla, ajo`): efecto `reemplazarListasPerfil` con `["Maní"]` y `["Cebolla","Ajo"]`; componentes `resumen_medidas`, `calendario_inteligente` (`pesoActualKg 70`, `pesoMetaKg 66.5`), `plan_calorico`; botón "Ver mi plan calórico" → `ir:/mi-plan`.
- Rechazos de peso (`70 kilos`, `70.5`, `setenta`, `70kg`) → "no te entendí". Rangos: `9`/`201` → "El peso debe estar entre 10 y 200 kg."; altura `301` → "La altura debe estar entre 10 y 300 cm."; grasa `100` % y `70` kg con sus avisos; en todos `intentos = 1`.
- Tercer intento fallido en el peso: respuesta "Cristhian, para seguir necesito una respuesta concreta. Escribe solo el número, por ejemplo: 70.".
- GER no positivo (mujer, 99 años, `10`, `10`, Sedentario, No) → vuelve a `ESPERANDO_PESO` con "Con estas medidas no podemos calcular tu gasto. Revisemos tus datos.".
- Estado incompleto (`PREGUNTANDO_OBJETIVO` sin datos) → 500 `INTERNO`.

**CONTROL_DIARIO**, caso A (`ctx` con el plan de `MEDIDAS_DEMO`, 85.5 kg, proteína elegida `alta`):

- Opciones de proteína: `a) Normal · 1.2 g/kg (103 g al día)`, `b) Alta · 1.6 g/kg (137 g al día)`, `c) Muy alta · 2 g/kg (171 g al día)`; `c` → `muy_alta` y "Listo.".
- "No" directo → efecto `guardarControl` sin ejercicios y "Tu gasto total de hoy es **2,064 kcal** y tus calorías objetivo son **1,793 kcal**. Tu almuerzo de hoy: **717 kcal**.".
- `Sí, a, 2, Correr moderado, 60, No, Sí` → confirmación "Esto es lo que registraste:\n• correr · 60 min · moderada (+624 kcal)" y final "**2,688 kcal** … **2,417 kcal** … **967 kcal**"; componente con `gastoTotalHoyKcal 2688`, `kcalActividad 624`, `almuerzoHoyKcal 967`; botón "Ver menú del día" → `ir:/menu-del-dia`.
- Natación pasa directo a la duración; `media hora` y `1 h` → `natacion-moderada` 30 y `pesas-suave` 60.
- 5 ejercicios → `CONFIRMANDO_EJERCICIOS` con "Ya registraste 5 ejercicios, el máximo por día." al inicio.
- `400` → "La duración debe estar entre 5 y 300 minutos."; `1.25 horas` → avanza.
- Categoría `c` sin ejercicios guarda; con ejercicios confirma. "No" en la confirmación → "Empecemos de nuevo." y `ejercicios: []`.
- Control ya hecho: "Hoy ya registraste: correr · 60 min · moderada."; "no" → completa sin efectos con `almuerzoHoyKcal 967`; "si" → `PREGUNTANDO_PROTEINA`.
- Sin plan o sin peso → 409.
- No entendidos en cada paso (`quizá`, `yoga`, `nada de eso`, `9`, `mucho`, `tal vez`) → "no te entendí" y el mismo paso.

**CONTROL_DIARIO**, caso B (Carlos de la semilla, 85 kg, plan `normal` 1789):

- Opciones de proteína: `a) Normal · 1.2 g/kg (102 g al día)`, `b) Alta · 1.6 g/kg (136 g al día)`, `c) Muy alta · 2 g/kg (170 g al día)`.
- `b`, "No" → "Tu gasto total de hoy es **2,058 kcal** y tus calorías objetivo son **1,789 kcal**. Tu almuerzo de hoy: **716 kcal**.".
- `b` + correr moderado 60 → línea "• correr · 60 min · moderada (+621 kcal)" y final "**2,679 kcal** … **2,410 kcal** … **964 kcal**".

### 11.3 Casos de uso (fakes de repositorio y de puertos públicos)

- `init` guarda la conversación abierta con `mensajes 0`, `version 0`.
- 12 `init` seguidos (un minuto de diferencia) dejan 10 conversaciones: no está la primera, está la última.
- Mensaje con `mensajes = 60` → 422 `REGLA_NEGOCIO`.
- Estado guardado con `paso: "INVENTADO"` → 500.
- Conversación cerrada → 404; completada → 409; ajena → 404.
- `version` cambiada entre lectura y escritura → 409 y no se llamó a ningún efecto confirmado (el fake de la unidad de trabajo revierte).
- Estado manipulado: enviar `estado: { paso: "PREGUNTANDO_NO_ME_GUSTA" }` con `Lechuga` al iniciar → "no te entendí" y el estado del servidor sigue en `ESPERANDO_PESO`.

### 11.4 Integración (Testcontainers)

- Recorrido completo de Carlos sobre un cliente nuevo con `datosIniciales { anioNacimiento: 1973, sexo: "hombre" }` y reloj fijo `2026-11-09T14:00:00Z`: mensajes `85`, `180`, `Sedentario`, `No ❌`, `c`, `Sí ✅, guardar mis datos`, `Lechuga`, `Cebolla`.
  - Antes de `Sí ✅…` no hay registro ni plan.
  - Después: `GET /me/medidas` → `edad 53`, `peso_kg 85`, `altura_cm 180`, `ger_kcal 1715`, `gasto_diario_kcal 2058`, objetivo `perder_15_por_ciento` con `peso_inicial_kg 85`, `perdida_peso_kg 12.75`, `deficit_diario_kcal 268.97`, `calorias_objetivo_kcal 1789.03`.
  - Plan: `gerKcal 1715`, `gastoTotalBaseKcal 2058`, `caloriasObjetivoKcal 1789`, `objetivo.clave bajar_15_12m`.
  - Al final: perfil con `alergias ["Lechuga"]`, `noMeGusta ["Cebolla"]`, `datos { sexo hombre, edad 53, pesoKg 85, tallaCm 180, imc 26.2 }`.
- Rehacer el plan con control de hoy: Carlos con control (correr 60, `gastoTotalHoyKcal 2679`) rehace el plan con `95`, `180`, `a`, `No`, `c`, `Sí`, `ninguna`, `nada` → el control conserva `correr-moderado` y `gastoTotalHoyKcal > 2679`.
- Atomicidad: si `reemplazarListas` falla en el último paso, la conversación sigue en `PREGUNTANDO_NO_ME_GUSTA` (`mensajes` sin cambio).
- Concurrencia: dos `message` simultáneos sobre la misma conversación → uno 200 y otro 409; un solo registro nutricional creado.
- `UnidadDeTrabajo` anidada: un error en la `fn` interna revierte la externa.

### 11.5 E2E (Supertest)

- `POST /chat/init` sin CSRF → 403; con sesión de equipo → 403; sin sesión → 401.
- `contexto: "DESPENSA"` → 422; `clientTime: "ayer"` → 422; `mensaje` de 501 caracteres → 422 `VALIDACION`; `close` con `../etc` → 422.
- `CONTROL_DIARIO` para un cliente sin plan → 409 "Primero calcula tu plan.".
- Conversación de otro cliente → 404 en `message` y en `close`.
- 31 mensajes en un minuto → el 31.º responde 429 `DEMASIADOS_INTENTOS`.
- Respuesta de `init` del plan validada con el esquema Zod `esquemaMensajeResponseDto` copiado del contrato de la web.

## 12 · Criterios de aceptación

1. Las pruebas de §11 pasan con los textos y números exactos.
2. Los flujos y la detección viven en `domain/` sin importar Nest, Prisma, Zod ni el dominio de otros módulos (lint de fronteras en verde).
3. El estado de cada conversación vive solo en `conversaciones`; el `estado` del cliente no cambia el resultado.
4. Cada paso, con sus efectos, es atómico; dos pasos concurrentes no duplican efectos.
5. Ningún cliente tiene más de 10 conversaciones guardadas.
6. Los endpoints respetan el `MensajeResponseDto` del contrato sin cambios.
7. `pnpm verificar`, `pnpm test:integracion` y `pnpm test:e2e` en verde; cobertura ≥ 90 % en `domain` y `application` de `asistente`.

## 13 · Supuestos y pendientes

| # | Tema | Decisión o pendiente |
|---|---|---|
| S-11.1 | Cerebro | Ya escrito en `CEREBRO.md` §3.1 y §14 (SPEC 01): los puertos públicos pueden ser de comando (`ComandosNutricion`, `ComandosClientes`) y la `UnidadDeTrabajo` anidada reutiliza la transacción activa |
| S-11.2 | `UnidadDeTrabajo` anidada | Definida en la SPEC 02 §6.1, con su prueba en la SPEC 02 §10 |
| S-11.3 | Throttle | 30 por minuto por cliente, sumando `init` y `message` |
| S-11.4 | Mensaje | Se permiten `<` y `>` en el mensaje porque no se guarda ni se muestra como HTML; los caracteres de control se rechazan |
| S-11.5 | Entrada en `CONTROL_DIARIO` | Se mantiene sin `entrada`, como el mock. Si la web quiere ocultar el campo en las preguntas con opciones, se agrega `ENTRADA_OPCIONES` en una spec posterior |
| S-11.6 | Nueva respuesta 409 | "La conversación cambió en otra pestaña. Vuelve a intentarlo." no existe en el mock; la web la muestra como cualquier 409 |
| S-11.7 | Nombres de puertos de `clientes` | `ConsultaClientes.paraAsistente` y `ComandosClientes.reemplazarListas` están definidos en la SPEC 09 §7.5 y en la tabla de la SPEC 02 §5.1 |
| S-11.8 | Utilidades de ingredientes | `src/shared/domain/texto/nombre-ingrediente.ts` lo comparten `clientes` y `asistente` |
| S-11.9 | `datos_paciente` | Se mantiene en el contrato, pero ningún flujo lo emite en v1 |
| S-11.10 | Conversaciones viejas | Además del recorte a 10, no hay borrado por antigüedad. Si se quiere, se agrega a `limpieza.diaria` en la SPEC 18 |
