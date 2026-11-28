# SPEC 10 · Cálculos, medidas, plan calórico y control diario

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01, 02, 03, 05, 09 · Cerebro: §3.3 (módulo `nutricion`), §3.4, §4, §6, §7.1, §8, §10

## 1 · Objetivo

Crear el módulo `nutricion` del backend:

- Portar **todas** las fórmulas de `ambrosia-frontend/src/mock-server/calculos/` como funciones puras en `src/modules/nutricion/domain/services/`, con las mismas constantes y el mismo redondeo, y fijarlas con los números de referencia de Carlos y del resto de casos de las pruebas del mock.
- Exponer `POST /me/medidas`, `GET /me/medidas`, `GET /me/plan-calorico`, `GET /me/control-diario?fecha=` y `GET /catalogo/ejercicios`.
- Dejar el caso de uso interno `GuardarControlDiario` (sin endpoint), que usa el asistente (SPEC 11).
- Publicar los puertos que usan `asistente` (11), `catalogo` (12), `pedidos` (13), `clientes` (09 y 16).

Al terminar, el servidor calcula y guarda medidas, objetivo, plan y control con los mismos números que hoy muestra la web del cliente con su mock.

## 2 · Alcance

**Entra**
- `src/modules/nutricion/**` (dominio, casos de uso, puertos públicos, repositorios, controladores).
- Lectura de los catálogos `factores_actividad` y `ejercicios` (sembrados en la SPEC 03), con caché.
- Recalcular el control de hoy cuando cambia el plan.
- Evento `plan.actualizado` por el outbox.

**No entra**
- El chat y sus flujos: SPEC 11. Aquí solo se publican los comandos que el chat llama.
- La porción del almuerzo: SPEC 12 (usa `metasDelAlmuerzo` de aquí).
- La ficha de cliente del admin: SPEC 16 (usa `resumenClientes` de aquí).
- Pantallas para administrar factores o ejercicios: los catálogos se cambian por semilla o migración.
- La conexión real de la web: SPEC 19.

## 3 · Modelo de datos

Usa, sin cambios, estas tablas de la SPEC 03:

| Tabla | Uso |
|---|---|
| `factores_actividad` | Catálogo de niveles. Solo los `estado = activo` se ofrecen y se aceptan en altas nuevas |
| `ejercicios` | Catálogo con MET. Solo `activo = true` se ofrecen y se aceptan |
| `registros_nutricionales` | Un registro por cada envío de medidas. **Historial**: nunca se sobrescribe |
| `objetivos_nutricionales` | 1 a 1 con el registro, solo si el envío trae objetivo |
| `planes_caloricos` | Un plan vigente por cliente (`cliente_id` PK). Apunta al registro que lo generó |
| `controles_diarios` | Un control por cliente y día (`@@unique([clienteId, fecha])`) |
| `controles_ejercicios` | Ejercicios de cada control, con copia de nombre, tipo, categoría e intensidad |
| `clientes` | Solo lectura indirecta, por el puerto público de `clientes` (año de nacimiento y sexo) |

**Retención (decisión):** la base de datos conserva **todo** el historial de `registros_nutricionales` y `controles_diarios`. El mock guardaba solo 14 controles porque vivía en el navegador; esa regla no se porta. Los datos de salud se borran o anonimizan solo por el proceso de supresión de la Ley N.° 29733 (cerebro §7.1), que queda fuera de esta spec.

**IMC en `Decimal(7,1)`** (ya en `0001_inicial` de la SPEC 03; esta spec no agrega migración). El chat y la API aceptan peso 10–200 kg y talla 10–300 cm, así que el IMC puede llegar a 200 / 0,1² = 20 000, que no cabe en `Decimal(5,1)` (máximo 9 999,9).

**Índices que usa** (todos ya definidos en la SPEC 03 §6):

| Índice | Consulta |
|---|---|
| `registros_nutricionales (cliente_id, creado_en DESC)` | Último registro en `GET /me/medidas` y peso actual del control |
| `controles_diarios (cliente_id, fecha)` único | Control de un día, upsert del control de hoy, metas del almuerzo |
| `planes_caloricos (cliente_id)` PK | `GET /me/plan-calorico` |
| `controles_diarios (fecha)` | `resumenClientes` del admin (control de hoy de varios clientes) |

## 4 · Dominio

### 4.1 Reglas generales de cálculo

- Todas las fórmulas trabajan con `number` de JavaScript. Los `Decimal` de Prisma se convierten a `number` en el mapeador, nunca dentro del dominio.
- **Redondeo**: siempre `Math.round` de JavaScript (la mitad sube hacia +∞: `Math.round(620.5) = 621`, `Math.round(-0.5) = -0`). No usar `toFixed` ni redondeo bancario. Es lo que fija los números de referencia.
- `redondearCentesimas(v) = Math.round(v * 100) / 100`.
- `redondearDecima(v) = Math.round(v * 10) / 10`.
- Se mantienen los decimales en las operaciones intermedias y se redondea solo donde dice cada fórmula.

### 4.2 Constantes (archivo `domain/services/constantes-nutricion.ts`)

| Constante | Valor | Origen en el mock |
|---|---|---|
| `KCAL_POR_GRAMO` | `{ proteina: 4, grasa: 9, carbohidratos: 4 }` | `macros.ts` |
| `PORCENTAJE_GRASA_DEL_DIA` | `30` | `macros.ts` |
| `GRAMOS_PROTEINA_POR_KG` | `{ normal: 1.2, alta: 1.6, muy_alta: 2.0 }` | `proteina.ts` |
| `ESTRATEGIA_PROTEINA_POR_DEFECTO` | `"normal"` | `proteina.ts` |
| `REPARTO` | desayuno 35 % 07:30 · almuerzo 40 % 13:00 · cena 25 % 19:30 | `reparto-comidas.ts` |
| `LIMITES_IMC` | `{ bajoPeso: 18.5, normal: 25, sobrepeso: 30 }` | `imc.ts` |
| `MIFFLIN_ST_JEOR` | `{ peso: 10, talla: 6.25, edad: 5, ajusteHombre: 5, ajusteMujer: -161 }` | `mifflin-st-jeor.ts` |
| `KATCH_MCARDLE` | `{ base: 500, masaLibreDeGrasa: 22 }` | `katch-mcardle.ts` |
| `KCAL_POR_KG` | `7700` | `objetivo-nutricional.ts` |
| `IMC_OBESIDAD` | `30` | `objetivo-nutricional.ts` |
| `COMIDAS_POR_DIA` | `3` | `medidas.contrato.ts` |
| `PUNTOS_CALENDARIO` | `5` | `calendario.ts` |
| `PESO_MINIMO_KG` / `PESO_MAXIMO_KG` | `10` / `200` | `comun.contrato.ts` |
| `ALTURA_MINIMA_CM` / `ALTURA_MAXIMA_CM` | `10` / `300` | `comun.contrato.ts` |
| `EDAD_MINIMA` / `EDAD_MAXIMA` | `14` / `100` | `comun.contrato.ts` |
| `DURACION_MINIMA_EJERCICIO_MIN` / `DURACION_MAXIMA_EJERCICIO_MIN` | `5` / `300` | `control-diario.contrato.ts` |
| `MAXIMO_EJERCICIOS_POR_DIA` | `5` | `control-diario.contrato.ts` |

**Objetivos de pérdida** (`METAS_PERDIDA`, `objetivo-nutricional.ts`):

| Clave interna | `codigo` en JSON | `nombre` | % | Meses | Días |
|---|---|---|---|---|---|
| `bajar_5_3m` | `perder_5_por_ciento` | Perder aproximadamente el 5% en 3 meses | 5 | 3 | 90 |
| `bajar_10_6m` | `perder_10_por_ciento` | Perder aproximadamente el 10% en 6 meses | 10 | 6 | 180 |
| `bajar_15_12m` | `perder_15_por_ciento` | Perder aproximadamente el 15% en 12 meses | 15 | 12 | 365 |
| `bajar_25_12m` | `perder_25_por_ciento` | Perder aproximadamente el 25% en 12 meses, con supervisión profesional | 25 | 12 | 365 |
| `ganar_musculo` | `ganar_masa_muscular` | Recuperar/generar masa muscular | 0 | `null` | `null` |

**Objetivo del plan** (`OBJETIVOS`, `objetivos.ts`): las cuatro claves `bajar_*` → `{ etiqueta: "Bajar de peso", tipo: "bajar" }`; `ganar_musculo` → `{ etiqueta: "Ganar masa muscular", tipo: "ganar" }`.

**Metas del calendario** (`METAS_OBJETIVO`, `objetivos.ts`):

| Clave | `cambioPct` | Semanas | Descripción |
|---|---|---|---|
| `bajar_5_3m` | −5 | 13 | Bajar 5 % en 3 meses |
| `bajar_10_6m` | −10 | 26 | Bajar 10 % en 6 meses |
| `bajar_15_12m` | −15 | 52 | Bajar 15 % en 12 meses |
| `bajar_25_12m` | −25 | 52 | Bajar 25 % en 12 meses |
| `ganar_musculo` | 3 | 26 | Ganar masa muscular |

### 4.3 Fórmulas (`domain/services/`, una por archivo, todas puras)

| Archivo | Función | Definición exacta |
|---|---|---|
| `imc.ts` | `calcularImc(pesoKg, tallaCm)` | Error si alguno ≤ 0. `Math.round(peso / (talla/100)² × 10) / 10` |
| `imc.ts` | `clasificarImc(imc)` | `< 18.5` → `bajo_peso`; `< 25` → `normal`; `< 30` → `sobrepeso`; resto → `obesidad` |
| `mifflin-st-jeor.ts` | `gerMifflinStJeor({ sexo, edad, pesoKg, tallaCm })` | `10 × peso + 6.25 × talla − 5 × edad + (hombre ? 5 : −161)`, sin redondear |
| `mifflin-st-jeor.ts` | `calcularMifflinStJeor(medidas, factor)` | `{ gerKcal: redondearCentesimas(ger), gastoDiarioKcal: redondearCentesimas(ger × factor) }` |
| `composicion-corporal.ts` | `esGrasaValida(pesoKg, { tipo, valor })` | `valor` finito y `> 0`; si `porcentaje`, `< 100`; si `kilogramos`, `< pesoKg` |
| `composicion-corporal.ts` | `masaGrasaDesde(pesoKg, grasa)` | Error si no es válida. `porcentaje` → `redondearCentesimas(peso × valor / 100)`; `kilogramos` → `valor` |
| `katch-mcardle.ts` | `calcularKatchMcArdle(pesoKg, masaGrasaKg, factor)` | Error si `masaGrasa ≤ 0` o `≥ peso`. `ger = 500 + 22 × (peso − masaGrasa)`. Devuelve `masaGrasaKg`, `masaLibreGrasaKg = redondearCentesimas(peso − masaGrasa)`, `gerKcal = redondearCentesimas(ger)`, `gastoDiarioKcal = redondearCentesimas(ger × factor)` |
| `gasto-energetico.ts` | `calcularGer(datos, factor)` | Sin grasa → Mifflin-St Jeor (`metodo: "mifflin_st_jeor"`, masas `null`). Con grasa → Katch-McArdle (`metodo: "katch_mcardle"`). Siempre con el **peso real** |
| `objetivo-nutricional.ts` | `calcularPesoAjustado(pesoKg, tallaCm)` | Error si alguno ≤ 0. `peso / (talla / 100)` (ver §4.6) |
| `objetivo-nutricional.ts` | `elegirPesoInicial(peso, pesoAjustado, imc)` | `imc > 30` → peso ajustado; si no, peso real (30 exacto usa el real) |
| `objetivo-nutricional.ts` | `calcularObjetivoNutricional({ clave, pesoKg, tallaCm, imc, gdtKcal })` | `pérdida = días null ? 0 : pesoInicial × % / 100`; `déficitTotal = pérdida × 7700`; `déficitDiario = días null ? 0 : déficitTotal / días`; `caloríasObjetivo = gdt − déficitDiario`. Se devuelven `peso_ajustado_kg`, `peso_inicial_kg`, `perdida_peso_kg`, `deficit_total_kcal`, `deficit_diario_kcal` y `calorias_objetivo_kcal` con `redondearCentesimas`; `peso_real_kg = pesoKg` y `gdt_kcal = gdtKcal` tal cual |
| `objetivo-nutricional.ts` | `esObjetivoSeguro(objetivo, gerKcal)` | `calorias_objetivo_kcal > 0 && calorias_objetivo_kcal ≥ gerKcal` |
| `objetivo-nutricional.ts` | `claveDesdeCodigo(codigo)` | Inverso de la tabla de §4.2. Error si no existe |
| `gasto-total.ts` | `calcularGastoTotalDelDia(base, kcalEjercicio)` | Error si `kcalEjercicio < 0`. `base + Math.round(kcalEjercicio)` |
| `proteina.ts` | `calcularProteina(pesoKg, estrategia)` | `Math.round(peso × GRAMOS_PROTEINA_POR_KG[estrategia])` |
| `macros.ts` | `calcularMacrosDelDia(kcal, proteinaG)` | `grasaG = Math.round(kcal × 30 / 100 / 9)`; `carbohidratosG = max(0, Math.round((kcal − proteinaG × 4 − grasaG × 9) / 4))` |
| `reparto-comidas.ts` | `repartirSegunComidas(total)` | `d = Math.round(total × 35 / 100)`; `a = Math.round(total × 40 / 100)`; `c = Math.round(total) − d − a`. **La cena absorbe el redondeo**; el almuerzo nunca se corrige |
| `reparto-comidas.ts` | `repartirConMacros(kcal, macros)` | Aplica `repartirSegunComidas` por separado a kcal, proteína, grasa y carbohidratos. Devuelve 3 filas `{ comida, porcentaje, hora, kcal, proteinaG, grasaG, carbohidratosG }` en el orden de `REPARTO` |
| `kcal-ejercicio.ts` | `calcularKcalEjercicio(met, pesoKg, duracionMin)` | Error si alguno ≤ 0. `Math.round(met × peso × duración / 60)` |
| `medidas.ts` | `construirMedidas(datos, clave \| null, factor)` | Arma el `MedidasDto` completo (§6.2) con IMC, actividad, composición, cálculos y, si hay clave, `objetivo_nutricional` con `gdtKcal = gastoDiarioKcal` |
| `plan-calorico.ts` | `construirPlan(medidas, clave, estrategia, factor, ahora)` | Ver §4.4 |
| `control-diario.ts` | `construirControl({ plan, pesoKg, ejercicios, estrategia, ahora, dia })` | Ver §4.5 |
| `calendario.ts` | `construirCalendario(pesoKg, clave, perdidaKg?)` | Ver §4.7 |
| `datos-nutricionales.ts` | `edadDesdeAnioNacimiento(anio, anioLima)` | `anioLima − anio` |

### 4.4 Plan calórico (`construirPlan`)

Entrada: medidas (`sexo`, `edad`, `pesoKg`, `tallaCm`, `nivelActividad`, `grasa | null`), clave de objetivo, estrategia de proteína, factor del nivel y la fecha.

1. `imc = calcularImc(peso, talla)`.
2. `ger = calcularGer(...)`.
3. `objetivo = calcularObjetivoNutricional({ clave, peso, talla, imc, gdt: ger.gastoDiarioKcal })`.
4. `caloriasObjetivoKcal = Math.round(objetivo.calorias_objetivo_kcal)`.
5. `proteinaGramosDia = calcularProteina(peso, estrategia)`.
6. `macros = calcularMacrosDelDia(caloriasObjetivoKcal, proteinaGramosDia)`.
7. Resultado:

| Campo | Valor |
|---|---|
| `imc` | paso 1 |
| `clasificacionImc` | `clasificarImc(imc)` |
| `gerKcal` | `Math.round(ger.gerKcal)` |
| `formulaGer` | `ger.metodo` |
| `nivelActividad` | código del nivel |
| `gastoTotalBaseKcal` | `Math.round(ger.gastoDiarioKcal)` |
| `deficitDiarioKcal` | `objetivo.deficit_diario_kcal` (2 decimales, **fijo** durante el periodo: se guarda y no se recalcula cada día) |
| `caloriasObjetivoKcal` | paso 4 |
| `objetivo` | `{ clave, etiqueta, tipo }` de la tabla `OBJETIVOS` |
| `proteinaGramosDia` | paso 5 |
| `reparto` | `repartirConMacros(caloriasObjetivoKcal, macros)` |
| `actualizadoEn` | fecha ISO |

El plan que nace de `POST /me/medidas` usa **siempre** la estrategia `normal`. La proteína elegida cada día vive en el control.

### 4.5 Control diario (`construirControl`)

1. Por cada ejercicio: `kcal = calcularKcalEjercicio(met, pesoKg, duracionMin)`.
2. `kcalActividad = Σ kcal`.
3. `gastoTotalHoyKcal = calcularGastoTotalDelDia(plan.gastoTotalBaseKcal, kcalActividad)`.
4. `caloriasObjetivoHoyKcal = plan.caloriasObjetivoKcal + Math.round(kcalActividad)`.
5. `proteinaGramosDia = calcularProteina(pesoKg, estrategia)`.
6. `macros = calcularMacrosDelDia(caloriasObjetivoHoyKcal, proteinaGramosDia)`.
7. `reparto = repartirConMacros(caloriasObjetivoHoyKcal, macros)`.
8. `almuerzoHoyKcal = reparto[1].kcal`.
9. Copia `gerKcal` y `gastoTotalBaseKcal` del plan; `fecha` = día de Lima; `registradoEn` = ahora.

`pesoKg` es el `peso_kg` del **último** registro nutricional del cliente.

### 4.6 Decisión heredada a confirmar con el dueño: peso ajustado

`calcularPesoAjustado` devuelve `peso / talla_en_metros` (por ejemplo `100 / 1.65 = 60.606`). No es ninguna fórmula clínica conocida de peso ajustado (las habituales usan el peso ideal), pero es **literalmente** lo que hace el mock y lo fija la prueba `objetivo nutricional › peso ajustado = peso real / altura en metros` (`calcularPesoAjustado(100, 165) ≈ 60.606`) y la del flujo (`Peso ajustado: 60.61 kg`). **Se porta sin cambios.** Queda en §13 como pendiente P-10.1 para que el dueño lo confirme; si lo cambia, se actualizan a la vez el dominio, estas pruebas y el cerebro.

### 4.7 Calendario inteligente (`construirCalendario`)

- `pesoMetaKg`: si se pasa `perdidaKg` y `cambioPct < 0` → `redondearDecima(peso − perdidaKg)`; si no → `redondearDecima(peso × (1 + cambioPct / 100))`.
- `calcularCambioKg(peso, clave) = redondearDecima(|peso × cambioPct| / 100)`.
- 5 puntos, `tramos = 4`. Punto `i` (0–4): `semana = Math.round(semanas × i / 4)`, `pesoKg = redondearDecima(peso + (pesoMeta − peso) × i / 4)`.
- Salida: `{ objetivo: descripcion, pesoActualKg, pesoMetaKg, semanas: [{ semana, pesoKg }] }` (forma `CalendarioInteligenteDto` de la SPEC 11).

### 4.8 Objetos de valor y entidades

| Tipo | Archivo | Reglas |
|---|---|---|
| `NivelActividad` | `value-objects/nivel-actividad.vo.ts` | Unión `sedentario \| ligero \| moderado \| muy_activo \| extra_activo` |
| `FactorActividad` | `entities/factor-actividad.ts` | `{ codigo, nombre, descripcion, factor, estado }` (solo lectura) |
| `EjercicioCatalogo` | `entities/ejercicio-catalogo.ts` | `{ id, nombre, categoria, tipo, intensidad, met, activo }` |
| `GrasaIngresada` | `value-objects/grasa-ingresada.vo.ts` | `{ tipo: porcentaje \| kilogramos, valor }`, válida con `esGrasaValida` |
| `RegistroNutricional` | `entities/registro-nutricional.ts` | Inmutable. `crear()` exige peso y altura **enteros** en rango, edad 14–100 y GER > 0 |
| `PlanCalorico` | `entities/plan-calorico.ts` | Agregado por cliente. `rehacer(registro, clave)` recalcula y registra `PlanActualizado` |
| `ControlDiario` | `entities/control-diario.ts` | Agregado `(clienteId, fecha)`. `registrar(...)` valida 0–5 ejercicios de 5–300 min y recalcula |
| `EstrategiaProteina` | `value-objects/estrategia-proteina.vo.ts` | `normal \| alta \| muy_alta` |

### 4.9 Errores de dominio

| Clase | `codigo` | HTTP | Mensaje (textual) |
|---|---|---|---|
| `ErrorMedidasNoRegistradas` | `NO_ENCONTRADO` | 404 | Todavía no registras tus medidas. |
| `ErrorSinPlan` | `NO_ENCONTRADO` | 404 | Todavía no tienes un plan calórico. |
| `ErrorSinControl` | `NO_ENCONTRADO` | 404 | Todavía no haces tu control de ese día. |
| `ErrorGerNoPositivo` | `VALIDACION` | 422 | Con estas medidas no se puede calcular el gasto. · `campos: { calculos: "GER no positivo" }` |
| `ErrorObjetivoNoSeguro` | `REGLA_NEGOCIO` | 422 | Las calorías objetivo no pueden ser menores que tu gasto en reposo (GER). · `campos: { "objetivo_nutricional.calorias_objetivo_kcal": "Menor que el GER" }` |
| `ErrorGrasaInvalida` | `VALIDACION` | 422 | Porcentaje: "El porcentaje de grasa debe ser mayor que 0 y menor que 100." · Kilogramos: "Los kg de grasa deben ser mayores que 0 y menores que el peso." · `campos: { "composicion_corporal.valor_ingresado": <mensaje> }` |
| `ErrorNivelNoDisponible` | `VALIDACION` | 422 | Ese nivel de actividad no está disponible. · `campos: { "actividad.codigo": "No disponible" }` |
| `ErrorPerfilIncompleto` | `CONFLICTO` | 409 | Primero completa tu perfil. |
| `ErrorDatosNoCoinciden` | `VALIDACION` | 422 | Tu edad y sexo deben ser los de tu perfil. · `campos: { edad \| sexo: "No coincide con tu perfil" }` |
| `ErrorControlSoloHoy` | `REGLA_NEGOCIO` | 422 | Solo puedes registrar el control de hoy. |
| `ErrorControlSinPlan` | `CONFLICTO` | 409 | Primero calcula tu plan. |
| `ErrorEjercicioDesconocido` | `VALIDACION` | 422 | Ese ejercicio no está en el catálogo. · `campos: { idCatalogo: "Desconocido" }` |

### 4.10 Eventos

| Evento | `tipo` | `agregado` | `agregadoId` | `datos` | Cuándo |
|---|---|---|---|---|---|
| `PlanActualizado` | `plan.actualizado` | `plan_calorico` | id del cliente | `{ registroId, caloriasObjetivoKcal }` | Al rehacer el plan desde `POST /me/medidas` o desde el chat |

Sin PII (solo ids y números), como pide la SPEC 02. En v1 nadie lo consume de forma obligatoria; queda para notificaciones y métricas.

**Consume** `clientes.cliente_suprimido` (SPEC 09 §5.1) con `manejadorIdempotente("nutricion.suprimir_cliente", …)`: en una transacción borra `controles_diarios` (y `controles_ejercicios` en cascada), `planes_caloricos` y `registros_nutricionales` (y `objetivos_nutricionales` en cascada) del cliente. Prueba de integración: después del evento, las cuatro tablas no tienen filas del cliente, y un segundo envío del mismo evento no hace nada.

## 5 · Casos de uso (`application/use-cases/`)

| Caso de uso | Entrada | Pasos | Eventos | Errores |
|---|---|---|---|---|
| `GuardarMedidasUseCase` (`guardar-medidas.use-case.ts`) | `{ actor, medidas: MedidasEntrada }` | 1. Lee `datosIniciales` del cliente con `ConsultaClientes` (409 si no hay). 2. `edad = edadDesdeAnioNacimiento(anioNacimiento, reloj.anioLima())`; si `medidas.edad` o `medidas.sexo` no coinciden → 422. 3. Busca el factor por código entre los **activos** (caché) → 422 si no está. 4. Si hay grasa, `esGrasaValida` → 422. 5. Si trae `objetivo_nutricional`, `clave = claveDesdeCodigo(codigo)`; **todos los demás números del cliente se ignoran**. 6. `construirMedidas(...)`. 7. `ger_kcal ≤ 0` → 422 `VALIDACION`. 8. Con objetivo y `!esObjetivoSeguro` → 422 `REGLA_NEGOCIO`. 9. En **una transacción** (`UnidadDeTrabajo`): inserta `registros_nutricionales`; si hay objetivo inserta `objetivos_nutricionales`, hace upsert de `planes_caloricos` con `construirPlan(..., "normal")`, guarda `PlanActualizado` en el outbox y, si existe control de hoy, lo recalcula con `RecalcularControlDeHoy` dentro de la misma `tx`. 10. Devuelve el `MedidasDto` calculado | `plan.actualizado` (solo con objetivo) | 409, 422 |
| `ObtenerMedidasUseCase` | `{ actor }` | Último registro del cliente con su objetivo (si tiene) → `MedidasDto` | — | 404 |
| `ObtenerPlanUseCase` | `{ actor }` | Lee `planes_caloricos` del cliente → `PlanCaloricoDto` | — | 404 |
| `ObtenerControlUseCase` | `{ actor, fecha }` | Lee el control `(cliente, fecha)` con sus ejercicios por `orden` → `ControlDiarioDto` | — | 404 |
| `ListarEjerciciosUseCase` | — | Ejercicios activos por `categoria` (`cardio` primero) y `orden`, desde caché | — | — |
| `GuardarControlDiarioUseCase` (interno, sin endpoint) | `{ clienteId, fecha, estrategiaProteina, ejercicios: { idCatalogo, duracionMin }[] }` | 1. `fecha` debe ser `reloj.hoyLima()` → 422. 2. Plan del cliente → 409 si no hay. 3. Último registro (peso) → 409 si no hay. 4. 0–5 ejercicios, 5–300 min enteros → 422 `VALIDACION`. 5. Cada `idCatalogo` debe existir **y estar activo** → 422. 6. `construirControl(...)`. 7. En la `tx`: **upsert** por `(cliente_id, fecha)`; si existe, conserva su `id`, actualiza las columnas y **reemplaza** sus `controles_ejercicios` (borra y vuelve a insertar con `orden` 0..n−1). 8. Devuelve `ControlDiarioDto` | — | 409, 422 |
| `RecalcularControlDeHoyUseCase` (interno) | `{ clienteId, tx }` | Si hay control de hoy, lo vuelve a construir con el plan nuevo, el peso del último registro, la misma estrategia y los mismos ejercicios (MET leído del catálogo **aunque el ejercicio esté inactivo**, para no romper un control ya hecho). Si no hay control, no hace nada | — | — |

Los casos de uso son clases puras sin decoradores, registradas con `useFactory`. Reciben puertos por constructor:

| Puerto (`application/ports/`) | Símbolo | Métodos |
|---|---|---|
| `RepositorioRegistros` | `REPOSITORIO_REGISTROS` | `ultimo(clienteId, tx?)`; `insertar(registro, objetivo \| null, tx)` |
| `RepositorioPlanes` | `REPOSITORIO_PLANES` | `obtener(clienteId, tx?)`; `guardar(plan, tx)` |
| `RepositorioControles` | `REPOSITORIO_CONTROLES` | `obtener(clienteId, fecha, tx?)`; `guardar(control, tx)`; `deVarios(clienteIds, fecha)` |
| `CatalogosNutricion` | `CATALOGOS_NUTRICION` | `factoresActivos()`; `factor(codigo)` (incluye inactivos); `ejerciciosActivos()`; `ejercicio(id)` (incluye inactivos) |
| `ConsultaClientes` (de `clientes/application/public`, SPEC 09) | `CONSULTA_CLIENTES` | `datosIniciales(clienteId): { anioNacimiento, sexo } \| null` |

Además usan `RELOJ`, `GENERADOR_ID`, `UNIDAD_DE_TRABAJO` y `OUTBOX` de la SPEC 02.

### 5.1 Puertos públicos (`application/public/`)

Se publican **tres** puertos (SPEC 02 §5.1): lectura, comando y cálculo puro, para no crear un ciclo entre módulos (ver §7.6):

**`ConsultaNutricion`** (`consulta-nutricion.ts`, símbolo `CONSULTA_NUTRICION`, solo lectura, sin dependencias de otros módulos):

| Método | Devuelve | Lo usa |
|---|---|---|
| `obtenerPlan(clienteId, tx?)` | `PlanCaloricoDto \| null` | asistente (11) |
| `obtenerControlDeHoy(clienteId, tx?)` | `ControlDiarioDto \| null` | asistente (11), pedidos (13) |
| `pesoActualKg(clienteId, tx?)` | `number \| null` (peso del último registro) | asistente (11) |
| `datosNutricionales(clienteId, { anioNacimiento, sexo })` | `DatosNutricionalesDto \| null` (§6.7) | clientes (09) para `PerfilDto.datos` |
| `factoresActivos()` | `FactorActividad[]` | asistente (11) |
| `catalogoEjercicios()` | `EjercicioCatalogoDto[]` (activos) | asistente (11) |
| `metasDelAlmuerzo(clienteId, dia, tx?)` | `{ kcal, proteinaG, carbohidratosG, grasaG } \| null` | catalogo (12), pedidos (13) |
| `resumenClientes(clienteIds, dia)` | `Map<clienteId, ResumenNutricional>` (los ids sin datos no vienen en el mapa) | clientes (16) |

`metasDelAlmuerzo` devuelve `null` si no hay control ese día; si lo hay: `kcal = almuerzoHoyKcal` y los gramos de la fila `almuerzo` del reparto del control.

`ResumenNutricional` = `{ clienteId: string, imc: number \| null, pesoKg: number \| null, alturaCm: number \| null, comidasPorDia: number \| null, objetivoTipo: "bajar" \| "ganar" \| null, almuerzoHoyKcal: number \| null, controlHoyHecho: boolean }`. `imc`, `pesoKg`, `alturaCm` y `comidasPorDia` salen del **último** registro nutricional; `objetivoTipo` del plan; `almuerzoHoyKcal` y `controlHoyHecho` del control de `dia`. Sale con **una** consulta por lote (`unnest` + `LATERAL`, SQL en la SPEC 16 §7.2), nunca una por cliente. La SPEC 16 mapea `bajar` → `bajar_peso` y `ganar` → `subir_peso`.

**`ComandosNutricion`** (`comandos-nutricion.ts`, símbolo `COMANDOS_NUTRICION`, escritura, solo para el asistente):

| Método | Hace |
|---|---|
| `guardarMedidasDesdeChat(clienteId, medidas: MedidasDto, tx)` | Ejecuta `GuardarMedidasUseCase` dentro de la `tx` del paso del chat |
| `guardarControlDesdeChat(clienteId, { estrategiaProteina, ejercicios }, tx)` | Ejecuta `GuardarControlDiarioUseCase` con `fecha = reloj.hoyLima()` dentro de la `tx` |

**`CalculadoraNutricional`** (`calculadora-nutricional.ts`, símbolo `CALCULADORA_NUTRICIONAL`, síncrona y pura): fachada sobre `domain/services` para que los flujos del asistente muestren resúmenes **sin** importar el dominio de `nutricion`.

| Método | Delegado a |
|---|---|
| `calcularImc(pesoKg, tallaCm)` | `calcularImc` |
| `esGrasaValida(pesoKg, grasa)` | `esGrasaValida` |
| `previsualizarMedidas(datos, clave \| null, factor)` | `construirMedidas` |
| `esObjetivoSeguro(objetivo, gerKcal)` | `esObjetivoSeguro` |
| `construirCalendario(pesoKg, clave, perdidaKg?)` | `construirCalendario` |
| `kcalEjercicio(met, pesoKg, duracionMin)` | `calcularKcalEjercicio` |
| `proteinaDelDia(pesoKg, estrategia)` | `calcularProteina` |
| `gramosProteinaPorKg()` | `GRAMOS_PROTEINA_POR_KG` |
| `previsualizarControl(plan, pesoKg, ejercicios, estrategia, ahora, dia)` | `construirControl` |

La transacción compartida se resuelve en la SPEC 11 §7.3 (`UnidadDeTrabajo` anidada).

## 6 · Endpoints

Todos con `@Roles("cliente")`. Orden de revisión: 401 → 403 → 422 → 404/409/422.

| Método | Ruta | Entrada | Salida | Éxito |
|---|---|---|---|---|
| `POST` | `/api/v1/me/medidas` | `MedidasDto` (§6.2) | `MedidasDto` recalculado | 201 |
| `GET` | `/api/v1/me/medidas` | — | `MedidasDto` del último registro | 200 |
| `GET` | `/api/v1/me/plan-calorico` | — | `PlanCaloricoDto` | 200 |
| `GET` | `/api/v1/me/control-diario?fecha=YYYY-MM-DD` | query `fecha` obligatoria | `ControlDiarioDto` | 200 |
| `GET` | `/api/v1/catalogo/ejercicios` | — | `EjercicioCatalogoDto[]` | 200 |

### 6.1 Tipos comunes (de `ambrosia-frontend/src/api/comun.contrato.ts`)

| Tipo | Regla |
|---|---|
| `SexoDto` | `"hombre" \| "mujer"` |
| `NivelActividadDto` | `"sedentario" \| "ligero" \| "moderado" \| "muy_activo" \| "extra_activo"` |
| `ClaveObjetivoDto` | `"bajar_5_3m" \| "bajar_10_6m" \| "bajar_15_12m" \| "bajar_25_12m" \| "ganar_musculo"` |
| `EstrategiaProteinaDto` | `"normal" \| "alta" \| "muy_alta"` |
| Edad | entero 14–100 |
| IMC | número > 0 y ≤ 100000 |
| Kcal | entero 0–10000 |
| Día | `YYYY-MM-DD` (fecha que existe) |
| Fecha ISO | ISO 8601 con zona |
| Id | `^[a-z0-9-]{1,64}$` |

### 6.2 `MedidasDto` (snake_case, `medidas.contrato.ts`; entrada y salida)

| Campo | Tipo y límites |
|---|---|
| `edad` | entero 14–100 |
| `sexo` | `SexoDto` |
| `peso_kg` | **entero** 10–200 |
| `altura_cm` | **entero** 10–300 |
| `imc` | número > 0 ≤ 100000 (en la entrada se ignora) |
| `actividad` | `{ codigo: NivelActividadDto, nombre: string 1–40, factor: número > 0 ≤ 3 }` (en la entrada solo cuenta `codigo`) |
| `bascula_inteligente` | boolean |
| `composicion_corporal` | `null` o `{ tipo_medicion: "porcentaje" \| "kilogramos", valor_ingresado: número > 0, unidad: "%" \| "kg", masa_grasa_kg: número > 0, masa_libre_grasa_kg: número > 0 }` (en la entrada cuentan `tipo_medicion` y `valor_ingresado`) |
| `calculos` | `{ metodo: "mifflin_st_jeor" \| "katch_mcardle", ger_kcal: número > 0 ≤ 10000, gasto_diario_kcal: número > 0 ≤ 30000 }` (en la entrada se ignoran los números) |
| `objetivo_nutricional` | `null` (por defecto) u `ObjetivoNutricionalDto` (en la entrada solo cuenta `codigo`) |
| `comidas_por_dia` | literal `3` (por defecto `3`) |

`ObjetivoNutricionalDto`:

| Campo | Tipo y límites |
|---|---|
| `codigo` | `perder_5_por_ciento \| perder_10_por_ciento \| perder_15_por_ciento \| perder_25_por_ciento \| ganar_masa_muscular` |
| `nombre` | string 1–80 |
| `porcentaje_objetivo` | 0–100 |
| `periodo_meses` | entero > 0 o `null` |
| `periodo_dias` | entero > 0 o `null` |
| `peso_real_kg` | > 0 |
| `peso_ajustado_kg` | > 0 |
| `peso_inicial_kg` | > 0 |
| `perdida_peso_kg` | ≥ 0 |
| `deficit_total_kcal` | 0–1000000 |
| `deficit_diario_kcal` | 0–1000000 |
| `gdt_kcal` | > 0 ≤ 30000 |
| `calorias_objetivo_kcal` | > 0 ≤ 30000 |

**Coherencia que se valida en la entrada** (422 `VALIDACION`, mismas rutas de `campos` que el `superRefine` del contrato):

| Regla | `campos` |
|---|---|
| `bascula_inteligente` ⇔ `composicion_corporal !== null` | `composicion_corporal`: "Con báscula inteligente se envía la composición corporal; sin báscula, null." |
| `calculos.metodo` = `katch_mcardle` con composición, `mifflin_st_jeor` sin ella | `calculos.metodo`: "El método debe ser <esperado>." |
| `unidad` = `%` para porcentaje, `kg` para kilogramos | `composicion_corporal.unidad`: "La unidad debe ser <esperada>." |
| Porcentaje `valor_ingresado < 100` | `composicion_corporal.valor_ingresado`: "El porcentaje de grasa debe ser menor que 100." |
| `masa_grasa_kg < peso_kg` | `composicion_corporal.masa_grasa_kg`: "La grasa corporal debe ser menor que el peso." |
| `objetivo_nutricional.peso_real_kg = peso_kg` | `objetivo_nutricional.peso_real_kg`: "El peso real debe ser el peso registrado." |
| `objetivo_nutricional.gdt_kcal = calculos.gasto_diario_kcal` | `objetivo_nutricional.gdt_kcal`: "El GDT debe ser el gasto diario calculado." |
| `ganar_masa_muscular` ⇒ `deficit_diario_kcal = 0` y `periodo_dias = null` | `objetivo_nutricional.deficit_diario_kcal`: "Ganar masa muscular no tiene déficit ni periodo." |
| Pérdida ⇒ `periodo_dias !== null` | `objetivo_nutricional.periodo_dias`: "Los objetivos de pérdida necesitan un periodo." |
| `calorias_objetivo_kcal ≤ gdt_kcal` | `objetivo_nutricional.calorias_objetivo_kcal`: "Las calorías objetivo no pueden superar el GDT." |

El DTO de Nest (`infrastructure/http/dto/medidas.dto.ts`) replica tipos y límites con `class-validator` (`@IsInt`, `@Min`, `@Max`, `@IsIn`, `@ValidateNested`, `@IsOptional` + `@ValidateIf` para `null`). Las reglas de coherencia van en un validador de clase `MedidasCoherentes` que produce los `campos` de arriba. Una vez validado, el servidor **recalcula todo** y responde con sus números (§11, prueba "ignora cálculos alterados").

**Errores de `POST /me/medidas`**

| HTTP | `codigo` | Cuándo |
|---|---|---|
| 401 | `NO_AUTENTICADO` / `TOKEN_VENCIDO` | Sin sesión |
| 403 | `SIN_PERMISO` / `CSRF_INVALIDO` | Rol distinto de cliente o CSRF |
| 422 | `VALIDACION` | Esquema, coherencia, grasa inválida, nivel inactivo, edad/sexo que no coinciden con el perfil, GER no positivo |
| 409 | `CONFLICTO` | "Primero completa tu perfil." (sin `datosIniciales`) |
| 422 | `REGLA_NEGOCIO` | Calorías objetivo menores que el GER |

### 6.3 `GET /me/medidas`

Devuelve el último registro como `MedidasDto`:

- `actividad.nombre` sale de `factores_actividad` (join por código) y `actividad.factor` de la copia guardada `actividad_factor`.
- `composicion_corporal` se arma si `bascula_inteligente`, con `unidad` derivada del tipo.
- `objetivo_nutricional` desde `objetivos_nutricionales` o `null`.
- `comidas_por_dia` = `3`.

| HTTP | `codigo` | Mensaje |
|---|---|---|
| 404 | `NO_ENCONTRADO` | Todavía no registras tus medidas. |

### 6.4 `PlanCaloricoDto` (`plan-calorico.contrato.ts`)

| Campo | Tipo y límites |
|---|---|
| `imc` | número > 0 |
| `clasificacionImc` | `bajo_peso \| normal \| sobrepeso \| obesidad` |
| `gerKcal` | Kcal entero |
| `formulaGer` | `mifflin_st_jeor \| katch_mcardle` |
| `nivelActividad` | `NivelActividadDto` |
| `gastoTotalBaseKcal` | Kcal entero |
| `deficitDiarioKcal` | número 0–10000 (2 decimales) |
| `caloriasObjetivoKcal` | Kcal entero |
| `objetivo` | `{ clave: ClaveObjetivoDto, etiqueta: string 1–60, tipo: "bajar" \| "ganar" }` |
| `proteinaGramosDia` | entero 0–2000 |
| `reparto` | exactamente 3 `ComidaRepartoDto` |
| `actualizadoEn` | Fecha ISO |

`ComidaRepartoDto`: `{ comida: "desayuno" \| "almuerzo" \| "cena", hora: "07:30" \| "13:00" \| "19:30", porcentaje: 35 \| 40 \| 25, kcal: Kcal, proteinaG: entero 0–2000, grasaG: entero 0–2000, carbohidratosG: entero 0–2000 }`.

| HTTP | `codigo` | Mensaje |
|---|---|---|
| 404 | `NO_ENCONTRADO` | Todavía no tienes un plan calórico. |

### 6.5 `ControlDiarioDto` (`control-diario.contrato.ts`)

| Campo | Tipo y límites |
|---|---|
| `fecha` | Día |
| `gerKcal` | Kcal |
| `gastoTotalBaseKcal` | Kcal |
| `kcalActividad` | Kcal |
| `gastoTotalHoyKcal` | Kcal |
| `caloriasObjetivoHoyKcal` | Kcal |
| `reparto` | exactamente 3 `ComidaRepartoDto` |
| `almuerzoHoyKcal` | Kcal |
| `estrategiaProteina` | `EstrategiaProteinaDto` |
| `proteinaGramosDia` | entero 0–2000 |
| `ejercicios` | 0–5 `EjercicioRegistradoDto` en el orden registrado |
| `registradoEn` | Fecha ISO |

`EjercicioRegistradoDto`: `{ id: Id, nombre: string 1–60, categoria: "cardio" \| "fuerza", tipo: string 1–60, intensidad: "suave" \| "moderada" \| "intensa", duracionMin: entero 5–300, kcal: Kcal }`.

| HTTP | `codigo` | Cuándo / mensaje |
|---|---|---|
| 422 | `VALIDACION` | `fecha` ausente o mal escrita (`campos.fecha`) |
| 404 | `NO_ENCONTRADO` | Todavía no haces tu control de ese día. |

Se puede consultar cualquier día propio (historial); el anti-IDOR es natural porque se filtra por `cliente_id` del actor.

### 6.6 `GET /catalogo/ejercicios` → `EjercicioCatalogoDto[]`

`EjercicioCatalogoDto`: `{ id: Id, nombre: string 1–60, categoria: "cardio" \| "fuerza", tipo: string 1–60, intensidad: "suave" \| "moderada" \| "intensa", met: número > 0 ≤ 25 }`.

- Solo `activo = true`, ordenados por `categoria` (cardio, fuerza) y `orden`. Con la semilla salen los 17 ejercicios de la SPEC 03 §7.1 en el orden de `catalogo-ejercicios.ts`.
- Caché en memoria `catalogos:ejercicios` 86400 s y cabecera `Cache-Control: private, max-age=86400`.

### 6.7 `DatosNutricionalesDto` (para `PerfilDto.datos`, SPEC 09)

Lo arma `ConsultaNutricion.datosNutricionales(clienteId, { anioNacimiento, sexo })`:

| Campo | Origen |
|---|---|
| `sexo` | `datosIniciales.sexo` del cliente |
| `edad` | `edadDesdeAnioNacimiento(anioNacimiento, reloj.anioLima())` (se calcula al leer, nunca se guarda) |
| `tallaCm` | `altura_cm` del registro del plan vigente |
| `pesoKg` | `peso_kg` del registro del plan vigente |
| `imc` | `imc` del plan |
| `nivelActividad` | `nivel_actividad` del plan |
| `objetivo` | `{ clave: objetivo_clave, etiqueta: objetivo_etiqueta }` del plan |

Devuelve `null` si el cliente no tiene plan. Mismo efecto que el mock: el perfil solo muestra datos nutricionales después de guardar medidas **con** objetivo.

## 7 · Infraestructura

### 7.1 Repositorios Prisma (`infrastructure/persistence/`)

**`PrismaRegistrosRepository`**

- `ultimo(clienteId)`:
  ```ts
  prisma.registroNutricional.findFirst({
    where: { clienteId },
    orderBy: { creadoEn: "desc" },
    select: {
      id: true, edad: true, sexo: true, pesoKg: true, alturaCm: true, imc: true,
      actividadCodigo: true, actividadFactor: true, basculaInteligente: true,
      tipoMedicion: true, valorIngresado: true, masaGrasaKg: true, masaLibreGrasaKg: true,
      metodo: true, gerKcal: true, gastoDiarioKcal: true, comidasPorDia: true,
      actividad: { select: { nombre: true } },
      objetivo: { select: {
        codigo: true, clave: true, nombre: true, porcentajeObjetivo: true, periodoMeses: true,
        periodoDias: true, pesoRealKg: true, pesoAjustadoKg: true, pesoInicialKg: true,
        perdidaPesoKg: true, deficitTotalKcal: true, deficitDiarioKcal: true, gdtKcal: true,
        caloriasObjetivoKcal: true } },
    },
  })
  ```
- `pesoActual(clienteId)`: el mismo `findFirst` con `select: { pesoKg: true }`.
- `insertar`: `registroNutricional.create` y, si hay objetivo, `objetivoNutricional.create` con la misma `tx`.

**`PrismaPlanesRepository`**

- `obtener`: `planCalorico.findUnique({ where: { clienteId }, select: { imc, clasificacionImc, gerKcal, formulaGer, nivelActividad, gastoTotalBaseKcal, deficitDiarioKcal, caloriasObjetivoKcal, objetivoClave, objetivoEtiqueta, objetivoTipo, proteinaGramosDia, reparto, actualizadoEn, registroId } })`.
- `guardar`: `planCalorico.upsert({ where: { clienteId }, create, update })`.
- `datosNutricionales`: `findUnique` del plan con `select` de `imc`, `nivelActividad`, `objetivoClave`, `objetivoEtiqueta` y `registro: { select: { pesoKg: true, alturaCm: true } }` (un solo `JOIN` gracias a `relationJoins`).
- El JSON `reparto` se valida al leer con un esquema Zod en el mapeador (3 filas, horas y porcentajes fijos). Si no cumple → error `INTERNO`.

**`PrismaControlesRepository`**

- `obtener(clienteId, fecha)`: `controlDiario.findUnique({ where: { clienteId_fecha: { clienteId, fecha } }, select: { id, fecha, estrategiaProteina, proteinaGramosDia, gerKcal, gastoTotalBaseKcal, kcalActividad, gastoTotalHoyKcal, caloriasObjetivoHoyKcal, almuerzoHoyKcal, reparto, registradoEn, ejercicios: { orderBy: { orden: "asc" }, select: { ejercicioId, nombre, categoria, tipo, intensidad, duracionMin, kcal } } } })`.
- `guardar(control, tx)`: `upsert` por `clienteId_fecha` + `controlEjercicio.deleteMany({ where: { controlId } })` + `controlEjercicio.createMany(...)`, todo con la misma `tx`.
- `deVarios(clienteIds, fecha)`: `findMany({ where: { fecha, clienteId: { in: clienteIds } }, select: { clienteId, almuerzoHoyKcal } })`.
- `metasDelAlmuerzo`: `findUnique` con `select: { almuerzoHoyKcal: true, reparto: true }`.

**`resumenClientes`** (en `PrismaConsultaNutricion`): una sola consulta `$queryRaw` sobre `unnest(clienteIds)` con `LEFT JOIN LATERAL` al último `registros_nutricionales`, `LEFT JOIN planes_caloricos` y `LEFT JOIN controles_diarios` del día. El SQL completo y su plan esperado están en la SPEC 16 §7.2 (la pantalla que lo usa); se implementa aquí, en `nutricion`. Con `clienteIds` vacío no consulta.

**`PrismaCatalogosNutricion`**: lee `factores_actividad` (por `orden`) y `ejercicios` (por `categoria`, `orden`) completos, una vez, y los guarda en `Cache` con claves `catalogos:factores` y `catalogos:ejercicios` (TTL 86400 s, SPEC 02 §6.3). `factoresActivos` y `ejerciciosActivos` filtran en memoria. `Decimal` → `number` en el mapeador.

### 7.2 Mapeadores y presentadores

- `mapeador-nutricion.ts`: filas Prisma → entidades (con `Number(decimal)`).
- `medidas.presenter.ts`, `plan.presenter.ts`, `control.presenter.ts`, `ejercicios.presenter.ts`: entidades → DTO de §6. Los decimales de 2 cifras salen como `number` (no como string).

### 7.3 Controladores (`infrastructure/http/`)

| Archivo | Rutas |
|---|---|
| `medidas.controller.ts` | `POST /me/medidas`, `GET /me/medidas` |
| `plan-calorico.controller.ts` | `GET /me/plan-calorico` |
| `control-diario.controller.ts` | `GET /me/control-diario` (DTO de query `ConsultaControlDto` con `@Matches(/^\d{4}-\d{2}-\d{2}$/)` y validación de fecha existente) |
| `catalogo-ejercicios.controller.ts` | `GET /catalogo/ejercicios` |

Controladores delgados: validan el DTO, sacan el actor con `@ActorActual()`, llaman al caso de uso y pasan el resultado al presentador.

### 7.4 Caché e invalidación

| Clave | TTL | Se invalida |
|---|---|---|
| `catalogos:factores` | 86400 s | Por despliegue (la semilla o una migración cambian el catálogo). Si en el futuro hay pantalla de administración, se invalida al escribir |
| `catalogos:ejercicios` | 86400 s | Igual |

Plan, medidas y control **no** se cachean: son datos personales que cambian por el propio cliente y se leen por llave primaria.

### 7.5 Trabajos de cola

Ninguno. Todo es síncrono y rápido (< 50 ms): cálculo en memoria y 3–5 escrituras en una transacción.

### 7.6 Módulos Nest

Para evitar el ciclo `clientes ↔ nutricion` (clientes necesita `datosNutricionales` para el perfil y nutrición necesita `datosIniciales` de clientes):

- `infrastructure/nutricion-lectura.module.ts`: exporta `CONSULTA_NUTRICION` y `CALCULADORA_NUTRICIONAL`. Solo depende de Prisma y `shared`. **No** importa `ClientesModule`. Por eso `datosNutricionales` recibe `{ anioNacimiento, sexo }` del que llama.
- `infrastructure/nutricion.module.ts`: importa `NutricionLecturaModule` y `ClientesModule` (por `CONSULTA_CLIENTES`); registra casos de uso, controladores y exporta `COMANDOS_NUTRICION`.
- `ClientesModule` importa `NutricionLecturaModule`, nunca `NutricionModule`.
- `AsistenteModule` (SPEC 11) importa los dos de nutrición y `ClientesModule`.

## 8 · Rendimiento (guía de 31 puntos)

| # | Punto | Cómo | Cómo se comprueba |
|---|---|---|---|
| 08 | Sin N+1 | `resumenClientes` con 1 consulta por lote; control con `include` de ejercicios en un `JOIN` | Prueba de integración que cuenta consultas: 50 clientes → 2 consultas |
| 10 | Caché | Factores y ejercicios en memoria 24 h; `Cache-Control` en el catálogo | Prueba unitaria: 10 lecturas = 1 carga |
| 16 | Paralelo | `Promise.all` en `resumenClientes` y en la lectura de plan + peso + control del contexto del chat | Revisión de código y traza |
| 17 | Índices | Los de §3, ya en la SPEC 03 | `EXPLAIN ANALYZE` en la SPEC 18 sobre la semilla de volumen |
| 24 | Columnas necesarias | `select` explícito de §7.1 | Revisión; ningún `findMany` sin `select` |
| 03 | Sin llamadas duplicadas | `ControlDiarioDto` trae reparto, almuerzo y ejercicios en una respuesta | — |

## 9 · Seguridad

- Rol `cliente` en todos los endpoints. Cada consulta filtra por `actor.id`: no hay ids de cliente en rutas ni en cuerpos (anti-IDOR por diseño).
- Datos de salud (cerebro §7.1): nunca en logs ni en el payload del outbox (`plan.actualizado` solo lleva ids y kcal). El redactor de Pino ya oculta `telefono`; aquí además se prohíbe loguear el cuerpo de `POST /me/medidas` (nivel `debug` desactivado para esa ruta).
- No se confía en el cliente: todos los números de `MedidasDto` se recalculan; edad y sexo se comprueban contra el perfil.
- Validación estricta (`whitelist`, `forbidNonWhitelisted`): un campo extra en el JSON → 422.
- `POST` con CSRF de doble envío (SPEC 02).
- El administrador lee estos datos solo por `resumenClientes` (SPEC 16), que audita la lectura.

## 10 · Uso en las webs

Mapa de consumo. La conexión real (adaptadores `http/`) se hace en la SPEC 19.

| Endpoint | Archivo de `ambrosia-frontend` que lo consumirá | `// TODO:` que se resuelve |
|---|---|---|
| `POST /me/medidas`, `GET /me/medidas` | Lo llama el **backend** desde el chat (SPEC 11), no la web | `src/mock-server/handlers/medidas.ts:16` — "reemplazar por POST /me/medidas y GET /me/medidas del backend real (SPEC 16 §5.2); el backend recalcula con las mismas fórmulas, guarda medidas y objetivo_nutricional en el registro nutricional del paciente (historial) y rehace el plan." Se borra con todo `mock-server` en la SPEC 19 |
| `GET /me/plan-calorico` | `src/modulos/plan-calorico/infraestructura/http/repositorio-plan-calorico-http.ts` (nuevo, SPEC 19), elegido en `fabrica-repositorio-plan-calorico.ts` | `src/modulos/plan-calorico/infraestructura/fabrica-repositorio-plan-calorico.ts:6` — "devolver crearRepositorioPlanCaloricoHttp() (GET /me/plan-calorico, 404 → null) cuando USAR_MOCKS sea false (SPEC 16)." |
| `GET /me/control-diario?fecha=` | `src/modulos/control-diario/infraestructura/http/repositorio-control-diario-http.ts` (nuevo, SPEC 19) | `src/modulos/control-diario/infraestructura/fabrica-repositorio-control-diario.ts:5` — "API del control diario pendiente. Cuando exista, devolver crearRepositorioControlDiarioHttp() (GET /me/control-diario?fecha=, 404 → null) si USAR_MOCKS es false…" · `src/modulos/control-diario/infraestructura/mocks/repositorio-control-diario-mock.ts:9` — "simulación temporal del API del control diario hasta que exista el backend." |
| Persistencia real de controles | Base de datos | `src/mock-server/db.ts:173` — "quitar cuando existan las APIs del asistente chat y del control diario; mientras tanto conversaciones y controles viven solo en memoria…" · `src/mock-server/db.ts:178` — "quitar junto con sinDatosTemporales…" |
| Efecto `guardarMedidas` del chat | `ComandosNutricion.guardarMedidasDesdeChat` (SPEC 11) | `src/mock-server/asistente/motor-flujos.ts:57` — "en el backend real el servicio del chat envía este JSON (con objetivo_nutricional) a POST /me/medidas al tocar "Sí ✅, guardar mis datos" (SPEC 16 §5.2)." En el backend no hay llamada HTTP interna: el chat llama al puerto `ComandosNutricion` dentro de su transacción |
| `GET /catalogo/ejercicios` | Sin consumidor en la web hoy (el chat trae el catálogo del servidor). Queda para pantallas futuras | — |
| `PerfilDto.datos` | `GET /me/perfil` (SPEC 09) | — |

**Sin cambios de contrato** en `medidas.contrato.ts`, `plan-calorico.contrato.ts` ni `control-diario.contrato.ts`: el backend respeta los DTO tal cual.

**Admin:** `ambrosia-admin` consume `resumenClientes` solo a través de `/admin/clientes*` (SPEC 16).

## 11 · Pruebas

### 11.1 Unitarias del dominio (`domain/services/*.spec.ts`)

Se portan **todas** las pruebas de `ambrosia-frontend/src/mock-server/tests/calculos/` con los mismos números. Los casos con peso decimal (85.5 kg) prueban las funciones puras; el chat y la API solo aceptan pesos enteros.

**IMC y clasificación**

| Caso | Esperado |
|---|---|
| `calcularImc(85.5, 180)` | 26.4 |
| `calcularImc(60, 165)` | 22 |
| `calcularImc(0, 180)`, `calcularImc(70, -1)` | error |
| `clasificarImc` 18.4 / 18.5 / 24.9 / 25 / 29.9 / 30 | bajo_peso / normal / normal / sobrepeso / sobrepeso / obesidad |

**Factores** (tabla del dueño, `factores-actividad.ts`)

| Código | Nombre | Descripción | Factor |
|---|---|---|---|
| `sedentario` | Sedentario | paso la mayor parte del día sentado | 1.2 |
| `ligero` | Actividad ligera | camino y me muevo durante el día | 1.375 |
| `moderado` | Actividad moderada | ejercicio 3-5 días por semana | 1.55 |
| `muy_activo` | Muy activo | ejercicio intenso 6-7 días por semana | 1.725 |
| `extra_activo` | Extra activo | trabajo físico o entreno 2 veces al día | 1.9 |

`calcularGastoTotalBase(1000, nivel) = Math.round(1000 × factor)` para los 5; `1720 × 1.2 → 2064`.

**Gasto energético**

| Caso | Esperado |
|---|---|
| Mifflin hombre 85 kg, 175 cm, 40 años | GER 1748.75; con 1.375 → GDT 2404.53 |
| Mifflin mujer 60 kg, 165 cm, 30 años | 1320.25 |
| Mifflin hombre 70 kg, 166 cm, 40 años, ligero | GER 1542.5 · GDT 2120.94 |
| `masaGrasaDesde(70, 25 %)` / `(70, 17.5 kg)` | 17.5 / 17.5 |
| `esGrasaValida(70, …)`: % 0 / 99.9 / 100; kg 69.9 / 70 / 80 | false / true / false; true / false / false |
| `masaGrasaDesde(70, 70 kg)` | error |
| Katch 70 kg, 17.5 kg grasa, 1.375 | `{ masa_grasa 17.5, masa_libre 52.5, GER 1655, GDT 2275.63 }` |
| Katch 70 kg con 25.5 % | masa grasa 17.85 · masa libre 52.15 · GER 1647.3 · GDT 2265.04 |
| `construirMedidas` 40 años, 70 kg, 166 cm, ligero, 17.5 kg | IMC 25.4, `katch_mcardle`, GER 1655, GDT 2275.63, `unidad "kg"`, `objetivo_nutricional: null`, `comidas_por_dia: 3`; con 25 % da los mismos cálculos con `unidad "%"` |

**Objetivo nutricional**

| Caso | Esperado |
|---|---|
| `calcularPesoAjustado(100, 165)` | ≈ 60.606 (3 decimales) |
| `elegirPesoInicial(70, 42.17, 25.4)` / `(70, 42.17, 30)` / `(100, 60.61, 36.7)` | 70 / 70 / 60.61 |
| `bajar_5_3m`, 70 kg, 166 cm, IMC 25.4, GDT 2502 | ajustado 42.17 · inicial 70 · pérdida 3.5 · déficit total 26950 · diario 299.44 · calorías 2202.56 |
| `bajar_10_6m`, 100 kg, 165 cm, IMC 36.7, GDT 2500 | inicial 60.61 · pérdida 6.06 · diario 259.26 · calorías 2240.74 |
| `ganar_musculo`, GDT 2502 | % 0 · periodos `null` · pérdida 0 · déficits 0 · calorías 2502 |
| `bajar_25_12m`, 70/166, GDT 1700 | calorías 1330.82; seguro con GER 1300, no seguro con GER 1400 |
| GDT 2275.63 (Katch de arriba): `bajar_5_3m` / `bajar_25_12m` / `ganar_musculo` | 1976.19 / 1906.45 / 2275.63 |
| 70/166 sedentario sin báscula, `bajar_25_12m` | calorías 1481.82 < GER 1542.5 → no seguro |
| `claveDesdeCodigo("perder_25_por_ciento")` / `("ganar_masa_muscular")` | `bajar_25_12m` / `ganar_musculo` |

**Proteína, macros, reparto y ejercicio**

| Caso | Esperado |
|---|---|
| Proteína 85.5 kg: normal / alta / muy_alta | 103 / 137 / 171 |
| `calcularMacrosDelDia(2064, 137)` | `{ proteinaG 137, grasaG 69, carbohidratosG 224 }` |
| `calcularMacrosDelDia(800, 300).carbohidratosG` | 0 |
| `repartirCalorias(2064)` | 722 / 826 / 516 con 35·07:30, 40·13:00, 25·19:30 |
| `repartirSegunComidas(2688)` | 941 / 1075 / 672 |
| `repartirSegunComidas(2001)` | 700 / 800 / 501 (la cena absorbe; `Math.round(2001 × 0.25) = 500`) |
| Suma de partes para 0, 1, 999, 1503, 2064, 2687, 4011 | igual al total |
| `calcularKcalEjercicio(7.3, 85.5, 60)` / `30` min | 624 / 312 |
| `calcularKcalEjercicio(7.3, 85, 60)` | 621 (`620.5` redondea hacia arriba) |
| `calcularGastoTotalDelDia(2064, 624)` / `(2064, 0)` / `(2064, −1)` | 2688 / 2064 / error |
| MET, peso o duración ≤ 0 | error |

**Calendario**

| Caso | Esperado |
|---|---|
| `calcularPesoMeta(85.5, "bajar_10_6m")` | 77 |
| `calcularCambioKg(85.5, "bajar_10_6m")` | 8.6 |
| `calcularPesoMeta(80, "ganar_musculo")` | 82.4 |
| `construirCalendario(85.5, "bajar_10_6m")` | objetivo "Bajar 10 % en 6 meses", meta 77, semanas `0·85.5, 7·83.4, 13·81.3, 20·79.1, 26·77` |
| `construirCalendario(70, "bajar_5_3m", 3.5)` | `pesoMetaKg` 66.5 |

### 11.2 Números de referencia de Carlos

**A · Caso de la guía** (función pura; 53 años, hombre, 180 cm, **85.5 kg**, sedentario, sin báscula, `bajar_15_12m`):

| Dato | Valor |
|---|---|
| IMC | 26.4 · sobrepeso |
| GER (Mifflin) | 1720 |
| GDT / gasto base | 2064 |
| Peso ajustado / inicial | 47.5 / 85.5 |
| Pérdida · déficit total · déficit diario | 12.83 kg · 98752.5 · **270.55** |
| Calorías objetivo | 1793.45 → **1793** |
| Plan con proteína `alta` (como `MEDIDAS_DEMO`) | proteína 137 · macros 137 / 60 / 176 · reparto 628 / 717 / 448 · almuerzo 55 P / 24 G / 70 C |
| Plan con proteína `normal` | proteína 103 · macros 103 / 60 / 210 · almuerzo 41 P / 24 G / 84 C |
| Con 28 % de grasa (Katch) | GER 1854 · gasto base 2225 |
| Control `alta` + correr moderado 60 min | +624 · gasto hoy **2688** · objetivo hoy **2417** · reparto 846 / **967** / 604 · macros 137 / 81 / 285 · almuerzo 55 P / 32 G / 114 C |
| Control `alta` sin ejercicio | reparto 628 / 717 / 448 |
| Control con correr moderado 60 + pesas suave 30 | `kcalActividad` 774 (624 + 150) |
| Control `normal` + correr 60 | almuerzo 967 · 41 P / 32 G / 128 C |

**B · Carlos de la semilla y del chat** (mismo perfil con **85 kg enteros**, que es lo que guarda `registros_nutricionales.peso_kg SmallInt` y lo que acepta el chat; números fijados por `motor-flujos.test.ts`):

| Dato | Valor |
|---|---|
| IMC | 26.2 |
| GER · GDT | 1715 · 2058 |
| Peso ajustado | 47.22 |
| Pérdida · déficit total · déficit diario | 12.75 · 98175 · 268.97 |
| Calorías objetivo | 1789.03 → **1789** |
| Plan (`normal`, como lo crea `POST /me/medidas`) | proteína 102 · macros 102 / 60 / 210 · reparto 626 / 716 / 447 · almuerzo 41 P / 24 G / 84 C |
| Control `alta` + correr moderado 60 min | +621 · gasto hoy 2679 · objetivo hoy 2410 · reparto 844 / **964** / 602 · proteína 136 · macros 136 / 80 / 287 · almuerzo 54 P / 32 G / 115 C |
| Control `normal` + correr 60 | almuerzo 964 · 41 P / 32 G / 128 C |
| `DatosNutricionalesDto` | `{ sexo: "hombre", edad: 53, pesoKg: 85, tallaCm: 180, imc: 26.2, nivelActividad: "sedentario", objetivo: { clave: "bajar_15_12m", etiqueta: "Bajar de peso" } }` |

### 11.3 Casos de uso (fakes en memoria)

- `GuardarMedidas`:
  - Sin objetivo: solo inserta el registro; no toca plan ni control; sin evento.
  - Con objetivo: inserta registro + objetivo, rehace el plan con proteína `normal`, guarda `plan.actualizado` y recalcula el control de hoy (Carlos B con control: correr 60 sigue y `gastoTotalHoyKcal` cambia con el peso nuevo; con 95 kg pasa de 2679 a un valor mayor).
  - Ignora cálculos alterados: enviar `calculos.ger_kcal: 9999` devuelve 1655 (caso 70/166/17.5 kg).
  - Recalcula el objetivo: enviar `calorias_objetivo_kcal` alterado devuelve 1976.19.
  - 409 sin `datosIniciales`; 422 si la edad no es la del perfil; 422 con nivel inactivo; 422 `peso_kg: 5`; 422 `peso_kg: 70.5`; 422 `bascula_inteligente: true` sin composición.
  - 422 `REGLA_NEGOCIO` con `campos["objetivo_nutricional.calorias_objetivo_kcal"]` para 70/166 sedentario `perder_25_por_ciento`.
  - GER no positivo (mujer, 99 años, 10 kg, 10 cm) → 422 `VALIDACION` con `campos.calculos`.
  - Si falla el outbox, no queda registro ni plan (transacción).
- `GuardarControlDiario`:
  - Otro día → 422 `REGLA_NEGOCIO` "Solo puedes registrar el control de hoy.".
  - Sin plan → 409 "Primero calcula tu plan.".
  - `idCatalogo` desconocido o inactivo → 422 `campos.idCatalogo`.
  - Duración 4 o 301 → 422; 6 ejercicios → 422.
  - Guardar dos veces el mismo día reemplaza (un solo control, ejercicios nuevos, mismo `id`); con caminata rápida 30 min sobre Carlos B → `kcalActividad` 183.
  - Sin ejercicios es válido (`kcalActividad` 0).
- `ObtenerControl`: 404 con el texto exacto; otro cliente no ve el control (404).

### 11.4 Integración (Testcontainers)

- Repositorios: ida y vuelta de registro + objetivo con decimales (`270.55`, `98752.50`); `reparto` JSON.
- Upsert del control: 20 guardados concurrentes del mismo cliente y día dejan 1 fila (`@@unique`).
- `resumenClientes` con 50 clientes ejecuta exactamente 1 consulta (contador de consultas de Prisma); con una lista vacía, 0.
- El historial no se recorta: 30 controles en días distintos quedan los 30.

### 11.5 E2E (Supertest)

- Carlos de la semilla: `GET /me/plan-calorico` → `caloriasObjetivoKcal 1789`, `gerKcal 1715`; `GET /me/control-diario?fecha=<hoy>` → `almuerzoHoyKcal 964`, `kcalActividad 621`.
- `GET /me/control-diario?fecha=09/11/2026` → 422; día sin control → 404 "Todavía no haces tu control de ese día.".
- `POST /me/medidas` sin CSRF → 403; con sesión de equipo → 403; sin sesión → 401.
- `GET /catalogo/ejercicios` → 17 elementos, `correr-moderado` con `met 7.3`, cabecera `Cache-Control: private, max-age=86400`.
- Cliente nuevo: `GET /me/medidas` → 404 "Todavía no registras tus medidas."; `GET /me/plan-calorico` → 404 "Todavía no tienes un plan calórico.".

## 12 · Criterios de aceptación

1. Todas las pruebas de §11.1 y §11.2 pasan con los números exactos.
2. `POST /me/medidas` con objetivo crea registro, objetivo y plan, recalcula el control de hoy y deja un `plan.actualizado` en `eventos_outbox`, todo en una transacción.
3. `POST /me/medidas` ignora cualquier número calculado que envíe el cliente.
4. `GET /me/control-diario` y `GET /me/plan-calorico` responden los DTO exactos del contrato (validados en la prueba e2e con los esquemas Zod copiados de `ambrosia-frontend/src/api`).
5. `GuardarControlDiario` hace upsert por `(cliente, fecha)` y reemplaza los ejercicios.
6. La base conserva todo el historial de registros y controles.
7. `ConsultaNutricion`, `ComandosNutricion` y `CalculadoraNutricional` existen en `application/public/` y ningún otro módulo importa `nutricion/domain`.
8. `pnpm verificar`, `pnpm test:integracion` y `pnpm test:e2e` en verde; cobertura ≥ 90 % en `domain` y `application` de `nutricion`.

## 13 · Supuestos y pendientes

| # | Tema | Decisión o pendiente |
|---|---|---|
| P-10.1 | Peso ajustado | Se porta `peso / talla_m` tal cual (§4.6). **Confirmar con el dueño** |
| P-10.2 | Grasa 30 % del día | Se mantiene `PORCENTAJE_GRASA_DEL_DIA = 30`; el cerebro de la web lo marcaba "pendiente de confirmar" (spec 07 §11 del frontend) |
| S-10.1 | Retención | La BD conserva todo el historial (el mock guardaba 14 controles) |
| S-10.2 | Edad | Se calcula al leer desde `anioNacimiento` y el año de Lima; los registros guardan la edad usada en el cálculo |
| S-10.3 | Edad y sexo en `POST /me/medidas` | Deben coincidir con `datosIniciales` del perfil (422 si no). El mock confiaba en el cuerpo |
| S-10.4 | Puertos públicos de comando | `ComandosNutricion` escribe con la `tx` del llamador. Lo admite `CEREBRO.md` §3.1 (SPEC 01) y figura en la SPEC 02 §5.1 |
| S-10.5 | Tres puertos públicos | Se separan lectura (`ConsultaNutricion`), escritura (`ComandosNutricion`) y cálculo puro (`CalculadoraNutricional`) para evitar el ciclo con `clientes` y para que el asistente no importe el dominio de `nutricion` |
| S-10.6 | Peso decimal | Las fórmulas aceptan decimales (pruebas con 85.5 kg), pero la API y la BD solo guardan pesos enteros (`SmallInt`). Por eso el Carlos de la semilla da 1789 / 964 y no 1793 / 967 |
| S-10.7 | Catálogos | Factores y ejercicios solo cambian por semilla o migración en v1 |
| S-10.8 | `GET /catalogo/ejercicios` | Exige rol `cliente` (cerebro §5) aunque sea un catálogo |
