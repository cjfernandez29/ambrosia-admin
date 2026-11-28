# SPEC 03 · Base de datos

> Estado: **pendiente** · Repositorio: `ambrosia-backend` · Depende de: 01, 02 · Cerebro: §4 (convenciones de datos), §8 (rendimiento)

## 1 · Objetivo

Definir el esquema completo de PostgreSQL con Prisma para todo Ambrosía, con:

- tipos, restricciones y llaves;
- índices, cada uno con la consulta que lo usa;
- la migración inicial;
- la semilla de demostración.

Las specs siguientes **no inventan tablas** ni agregan migraciones de esquema: todo el esquema de v1 está aquí, en una sola migración `0001_inicial`, porque el repositorio `ambrosia-backend` es nuevo. Después de v1, un cambio se hace con una migración nueva siguiendo expandir → migrar → contraer, y se anota en §14.

## 2 · Alcance

**Entra**
- `prisma/schema.prisma` completo.
- Migración `0001_inicial` con el SQL adicional de §5.
- Rol de base de datos de la app.
- Semilla de catálogos fijos (siempre).
- Semilla de demostración (solo desarrollo).
- `pnpm admin:crear`.

**No entra**
- Repositorios: cada módulo escribe los suyos en su spec.

## 3 · Reglas del esquema

- Modelos en PascalCase español, tablas en `snake_case` plural (`@@map`) y columnas en `snake_case` (`@map`).
- IDs `@db.Uuid` generados por la app (UUID v7). Los catálogos fijos usan un slug `String` como id.
- Fechas `@db.Timestamptz(3)`. Días `@db.Date`. Horas `String @db.VarChar(5)` (`HH:mm`).
- Dinero en `Int` (céntimos). Macros por 100 en `Decimal @db.Decimal(4,1)`. Valores del objetivo en `Decimal @db.Decimal(10,2)`.
- Los enumerados de Prisma usan los mismos valores que la API (`en_cocina`, `por_confirmar`) para que los mapeadores no traduzcan.
- Toda llave foránea lleva índice si se filtra o se une por ella.
- Borrado: los platos se borran de forma lógica (`eliminado_en`); usuarios y métodos se desactivan. Los pedidos guardan **copias** de nombres, gramos, precios, franja, zona y local, así que borrar o renombrar el catálogo no los cambia.

## 4 · `prisma/schema.prisma`

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["relationJoins"]
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum RolEquipo {
  administrador
  cocinero
  repartidor
}

enum TipoTitular {
  equipo
  cliente
}

enum Sexo {
  hombre
  mujer
}

enum UnidadPorcion {
  g
  ml
}

enum EstadoActivo {
  activo
  inactivo
}

enum EstadoPuntoRecojo {
  activo
  proximamente
}

enum TipoMetodoPago {
  billetera
  transferencia
}

enum EntregaInmediata {
  min_25_35
  min_35_45
  min_45_60
}

enum CategoriaEjercicio {
  cardio
  fuerza
}

enum Intensidad {
  suave
  moderada
  intensa
}

enum MetodoGer {
  mifflin_st_jeor
  katch_mcardle
}

enum TipoMedicionGrasa {
  porcentaje
  kilogramos
}

enum EstrategiaProteina {
  normal
  alta
  muy_alta
}

enum ContextoAsistente {
  PLAN_CALORICO
  CONTROL_DIARIO
}

enum EstadoPedido {
  recibido
  en_cocina
  en_camino
  listo_para_recoger
  entregado
}

enum EstadoPago {
  por_confirmar
  confirmado
  rechazado
}

enum TipoEntrega {
  delivery
  recojo
}

enum TipoComponente {
  menu
  carbohidrato
  ensalada
  bebida
}

enum OrigenComprobante {
  captura_pago
  foto_historial
}

enum TipoNotificacion {
  pedido
  pago
  menu
  general
}

enum PropositoArchivo {
  foto_plato
  comprobante_pago
  adjunto_reclamacion
}

enum EstadoArchivo {
  pendiente
  listo
}

enum TipoDocumento {
  dni
  ce
  pasaporte
}

enum TipoBien {
  producto
  servicio
}

enum TipoReclamacion {
  reclamo
  queja
}

enum AppWeb {
  cliente
  admin
}

model UsuarioEquipo {
  id             String    @id @db.Uuid
  nombre         String    @db.VarChar(80)
  nombreClave    String    @map("nombre_clave") @db.VarChar(80)
  correo         String    @unique @db.VarChar(254)
  hashContrasena String    @map("hash_contrasena") @db.VarChar(255)
  rol            RolEquipo
  activo         Boolean   @default(true)
  creadoEn       DateTime  @default(now()) @map("creado_en") @db.Timestamptz(3)
  actualizadoEn  DateTime  @updatedAt @map("actualizado_en") @db.Timestamptz(3)

  sesiones          Sesion[]
  pedidosAsignados  Pedido[]                @relation("RepartidorPedido")
  pagosResueltos    Pedido[]                @relation("ResolvioPago")
  cambiosEstado     HistorialEstadoPedido[]
  respuestasReclamacion RespuestaReclamacion[]

  @@index([rol, activo, nombre])
  @@index([nombreClave])
  @@map("usuarios_equipo")
}

model IntentoIngreso {
  correoHash     String    @id @map("correo_hash") @db.Char(64)
  fallos         Int       @default(0)
  bloqueadoHasta DateTime? @map("bloqueado_hasta") @db.Timestamptz(3)
  actualizadoEn  DateTime  @updatedAt @map("actualizado_en") @db.Timestamptz(3)

  @@map("intentos_ingreso")
}

model Cliente {
  id              String    @id @db.Uuid
  googleSub       String    @unique @map("google_sub") @db.VarChar(255)
  correo          String    @db.VarChar(254)
  nombre          String    @db.VarChar(120)
  nombreClave     String    @map("nombre_clave") @db.VarChar(120)
  telefonoCifrado String?   @map("telefono_cifrado") @db.Text
  telefonoHash    String?   @map("telefono_hash") @db.Char(64)
  anioNacimiento  Int?      @map("anio_nacimiento") @db.SmallInt
  sexo            Sexo?
  alergias        String[]  @default([]) @db.VarChar(40)
  noMeGusta       String[]  @default([]) @map("no_me_gusta") @db.VarChar(40)
  creadoEn        DateTime  @default(now()) @map("creado_en") @db.Timestamptz(3)
  actualizadoEn   DateTime  @updatedAt @map("actualizado_en") @db.Timestamptz(3)
  anonimizadoEn   DateTime? @map("anonimizado_en") @db.Timestamptz(3)

  sesiones        Sesion[]
  consentimientos Consentimiento[]
  direccion       DireccionEntrega?
  registros       RegistroNutricional[]
  plan            PlanCalorico?
  controles       ControlDiario[]
  conversaciones  Conversacion[]
  pedidos         Pedido[]
  notificaciones  Notificacion[]

  @@index([creadoEn(sort: Desc)])
  @@index([nombreClave])
  @@index([telefonoHash])
  @@map("clientes")
}

model Sesion {
  id               String      @id @db.Uuid
  familiaId        String      @map("familia_id") @db.Uuid
  tipoTitular      TipoTitular @map("tipo_titular")
  usuarioEquipoId  String?     @map("usuario_equipo_id") @db.Uuid
  clienteId        String?     @map("cliente_id") @db.Uuid
  hashRefresh      String      @unique @map("hash_refresh") @db.Char(64)
  agente           String?     @db.VarChar(300)
  ip               String?     @db.VarChar(64)
  ultimoUsoEn      DateTime    @default(now()) @map("ultimo_uso_en") @db.Timestamptz(3)
  expiraEn         DateTime    @map("expira_en") @db.Timestamptz(3)
  expiraAbsolutoEn DateTime    @map("expira_absoluto_en") @db.Timestamptz(3)
  revocadaEn       DateTime?   @map("revocada_en") @db.Timestamptz(3)
  motivoRevocacion String?     @map("motivo_revocacion") @db.VarChar(40)
  reemplazadaPorId String?     @map("reemplazada_por_id") @db.Uuid
  creadaEn         DateTime    @default(now()) @map("creada_en") @db.Timestamptz(3)
  iniciadaEn       DateTime    @default(now()) @map("iniciada_en") @db.Timestamptz(3)

  usuarioEquipo UsuarioEquipo? @relation(fields: [usuarioEquipoId], references: [id], onDelete: Cascade)
  cliente       Cliente?       @relation(fields: [clienteId], references: [id], onDelete: Cascade)

  @@index([usuarioEquipoId, revocadaEn])
  @@index([clienteId, revocadaEn])
  @@index([familiaId])
  @@index([expiraAbsolutoEn])
  @@map("sesiones")
}

model Consentimiento {
  id         String   @id @db.Uuid
  clienteId  String   @map("cliente_id") @db.Uuid
  version    String   @db.VarChar(40)
  tipos      String[] @db.VarChar(30)
  plataforma String   @db.VarChar(10)
  ip         String?  @db.VarChar(64)
  agente     String?  @db.VarChar(300)
  aceptadoEn DateTime @default(now()) @map("aceptado_en") @db.Timestamptz(3)

  cliente Cliente @relation(fields: [clienteId], references: [id], onDelete: Restrict)

  @@index([clienteId, aceptadoEn(sort: Desc)])
  @@map("consentimientos")
}

model DireccionEntrega {
  clienteId     String   @id @map("cliente_id") @db.Uuid
  direccion     String   @db.VarChar(120)
  referencia    String   @default("") @db.VarChar(120)
  dptoPiso      String?  @map("dpto_piso") @db.VarChar(40)
  lat           Decimal  @db.Decimal(9, 6)
  lng           Decimal  @db.Decimal(9, 6)
  zonaId        String   @map("zona_id") @db.VarChar(40)
  actualizadoEn DateTime @updatedAt @map("actualizado_en") @db.Timestamptz(3)

  cliente Cliente     @relation(fields: [clienteId], references: [id], onDelete: Cascade)
  zona    ZonaReparto @relation(fields: [zonaId], references: [id], onDelete: Restrict)

  @@index([zonaId])
  @@map("direcciones_entrega")
}

model FactorActividad {
  codigo      String       @id @db.VarChar(20)
  nombre      String       @db.VarChar(40)
  descripcion String       @db.VarChar(200)
  factor      Decimal      @db.Decimal(4, 3)
  estado      EstadoActivo @default(activo)
  orden       Int          @db.SmallInt

  registros RegistroNutricional[]

  @@map("factores_actividad")
}

model Ejercicio {
  id         String             @id @db.VarChar(40)
  nombre     String             @db.VarChar(60)
  categoria  CategoriaEjercicio
  tipo       String             @db.VarChar(60)
  intensidad Intensidad
  met        Decimal            @db.Decimal(4, 1)
  orden      Int                @db.SmallInt
  activo     Boolean            @default(true)

  @@index([categoria, tipo, orden])
  @@map("ejercicios")
}

model RegistroNutricional {
  id                 String             @id @db.Uuid
  clienteId          String             @map("cliente_id") @db.Uuid
  edad               Int                @db.SmallInt
  sexo               Sexo
  pesoKg             Int                @map("peso_kg") @db.SmallInt
  alturaCm           Int                @map("altura_cm") @db.SmallInt
  imc                Decimal            @db.Decimal(7, 1)
  actividadCodigo    String             @map("actividad_codigo") @db.VarChar(20)
  actividadFactor    Decimal            @map("actividad_factor") @db.Decimal(4, 3)
  basculaInteligente Boolean            @map("bascula_inteligente")
  tipoMedicion       TipoMedicionGrasa? @map("tipo_medicion")
  valorIngresado     Decimal?           @map("valor_ingresado") @db.Decimal(6, 2)
  masaGrasaKg        Decimal?           @map("masa_grasa_kg") @db.Decimal(6, 2)
  masaLibreGrasaKg   Decimal?           @map("masa_libre_grasa_kg") @db.Decimal(6, 2)
  metodo             MetodoGer
  gerKcal            Decimal            @map("ger_kcal") @db.Decimal(10, 2)
  gastoDiarioKcal    Decimal            @map("gasto_diario_kcal") @db.Decimal(10, 2)
  comidasPorDia      Int                @default(3) @map("comidas_por_dia") @db.SmallInt
  creadoEn           DateTime           @default(now()) @map("creado_en") @db.Timestamptz(3)

  cliente   Cliente               @relation(fields: [clienteId], references: [id], onDelete: Cascade)
  actividad FactorActividad       @relation(fields: [actividadCodigo], references: [codigo], onDelete: Restrict)
  objetivo  ObjetivoNutricional?
  plan      PlanCalorico?

  @@index([clienteId, creadoEn(sort: Desc)])
  @@map("registros_nutricionales")
}

model ObjetivoNutricional {
  registroId           String  @id @map("registro_id") @db.Uuid
  codigo               String  @db.VarChar(30)
  clave                String  @db.VarChar(20)
  nombre               String  @db.VarChar(80)
  porcentajeObjetivo   Decimal @map("porcentaje_objetivo") @db.Decimal(5, 2)
  periodoMeses         Int?    @map("periodo_meses") @db.SmallInt
  periodoDias          Int?    @map("periodo_dias") @db.SmallInt
  pesoRealKg           Decimal @map("peso_real_kg") @db.Decimal(10, 2)
  pesoAjustadoKg       Decimal @map("peso_ajustado_kg") @db.Decimal(10, 2)
  pesoInicialKg        Decimal @map("peso_inicial_kg") @db.Decimal(10, 2)
  perdidaPesoKg        Decimal @map("perdida_peso_kg") @db.Decimal(10, 2)
  deficitTotalKcal     Decimal @map("deficit_total_kcal") @db.Decimal(12, 2)
  deficitDiarioKcal    Decimal @map("deficit_diario_kcal") @db.Decimal(10, 2)
  gdtKcal              Decimal @map("gdt_kcal") @db.Decimal(10, 2)
  caloriasObjetivoKcal Decimal @map("calorias_objetivo_kcal") @db.Decimal(10, 2)

  registro RegistroNutricional @relation(fields: [registroId], references: [id], onDelete: Cascade)

  @@map("objetivos_nutricionales")
}

model PlanCalorico {
  clienteId            String    @id @map("cliente_id") @db.Uuid
  registroId           String    @unique @map("registro_id") @db.Uuid
  imc                  Decimal   @db.Decimal(7, 1)
  clasificacionImc     String    @map("clasificacion_imc") @db.VarChar(20)
  gerKcal              Int       @map("ger_kcal")
  formulaGer           MetodoGer @map("formula_ger")
  nivelActividad       String    @map("nivel_actividad") @db.VarChar(20)
  gastoTotalBaseKcal   Int       @map("gasto_total_base_kcal")
  deficitDiarioKcal    Decimal   @map("deficit_diario_kcal") @db.Decimal(10, 2)
  caloriasObjetivoKcal Int       @map("calorias_objetivo_kcal")
  objetivoClave        String    @map("objetivo_clave") @db.VarChar(20)
  objetivoEtiqueta     String    @map("objetivo_etiqueta") @db.VarChar(60)
  objetivoTipo         String    @map("objetivo_tipo") @db.VarChar(10)
  proteinaGramosDia    Int       @map("proteina_gramos_dia")
  reparto              Json
  actualizadoEn        DateTime  @updatedAt @map("actualizado_en") @db.Timestamptz(3)

  cliente  Cliente             @relation(fields: [clienteId], references: [id], onDelete: Cascade)
  registro RegistroNutricional @relation(fields: [registroId], references: [id], onDelete: Restrict)

  @@map("planes_caloricos")
}

model ControlDiario {
  id                      String             @id @db.Uuid
  clienteId               String             @map("cliente_id") @db.Uuid
  fecha                   DateTime           @db.Date
  estrategiaProteina      EstrategiaProteina @map("estrategia_proteina")
  proteinaGramosDia       Int                @map("proteina_gramos_dia")
  gerKcal                 Int                @map("ger_kcal")
  gastoTotalBaseKcal      Int                @map("gasto_total_base_kcal")
  kcalActividad           Int                @map("kcal_actividad")
  gastoTotalHoyKcal       Int                @map("gasto_total_hoy_kcal")
  caloriasObjetivoHoyKcal Int                @map("calorias_objetivo_hoy_kcal")
  almuerzoHoyKcal         Int                @map("almuerzo_hoy_kcal")
  reparto                 Json
  registradoEn            DateTime           @default(now()) @map("registrado_en") @db.Timestamptz(3)

  cliente    Cliente              @relation(fields: [clienteId], references: [id], onDelete: Cascade)
  ejercicios EjercicioDelControl[]

  @@unique([clienteId, fecha])
  @@index([fecha])
  @@map("controles_diarios")
}

model EjercicioDelControl {
  id          String     @id @db.Uuid
  controlId   String     @map("control_id") @db.Uuid
  ejercicioId String     @map("ejercicio_id") @db.VarChar(40)
  nombre      String     @db.VarChar(60)
  categoria   CategoriaEjercicio
  tipo        String     @db.VarChar(60)
  intensidad  Intensidad
  duracionMin Int        @map("duracion_min") @db.SmallInt
  kcal        Int
  orden       Int        @db.SmallInt

  control ControlDiario @relation(fields: [controlId], references: [id], onDelete: Cascade)

  @@index([controlId])
  @@map("controles_ejercicios")
}

model Conversacion {
  id            String            @id @db.Uuid
  clienteId     String            @map("cliente_id") @db.Uuid
  contexto      ContextoAsistente
  estado        Json
  abierta       Boolean           @default(true)
  completada    Boolean           @default(false)
  mensajes      Int               @default(0) @db.SmallInt
  version       Int               @default(0)
  creadaEn      DateTime          @default(now()) @map("creada_en") @db.Timestamptz(3)
  actualizadaEn DateTime          @updatedAt @map("actualizada_en") @db.Timestamptz(3)

  cliente Cliente @relation(fields: [clienteId], references: [id], onDelete: Cascade)

  @@index([clienteId, actualizadaEn(sort: Desc)])
  @@map("conversaciones")
}

model Configuracion {
  id                   Int              @id @default(1) @db.SmallInt
  horaInicioPedidos    String           @map("hora_inicio_pedidos") @db.VarChar(5)
  horaFinPedidos       String           @map("hora_fin_pedidos") @db.VarChar(5)
  entregaInmediata     EntregaInmediata @map("entrega_inmediata")
  inmediataActiva      Boolean          @default(false) @map("inmediata_activa")
  telefonoAtencion     String           @map("telefono_atencion") @db.VarChar(20)
  porcionBebidaMl      Int              @default(250) @map("porcion_bebida_ml") @db.SmallInt
  ignorarHorario       Boolean          @default(false) @map("ignorar_horario")
  razonSocial          String           @map("razon_social") @db.VarChar(160)
  ruc                  String           @db.VarChar(20)
  domicilioFiscal      String           @map("domicilio_fiscal") @db.VarChar(200)
  correoAtencion       String           @map("correo_atencion") @db.VarChar(254)
  versionConsentimiento String          @map("version_consentimiento") @db.VarChar(40)
  version              Int              @default(0)
  actualizadoEn        DateTime         @updatedAt @map("actualizado_en") @db.Timestamptz(3)
  actualizadoPorId     String?          @map("actualizado_por_id") @db.Uuid

  @@map("configuracion")
}

model Franja {
  id     String  @id @db.VarChar(40)
  inicio String  @db.VarChar(5)
  fin    String  @db.VarChar(5)
  activa Boolean @default(true)

  @@unique([inicio, fin])
  @@map("franjas")
}

model ZonaReparto {
  id            String  @id @db.VarChar(40)
  nombre        String  @db.VarChar(60)
  nombreClave   String  @unique @map("nombre_clave") @db.VarChar(60)
  distrito      String  @db.VarChar(60)
  provincia     String  @db.VarChar(60)
  costoCentimos Int     @map("costo_centimos")
  activa        Boolean @default(true)
  latMin        Decimal @map("lat_min") @db.Decimal(9, 6)
  latMax        Decimal @map("lat_max") @db.Decimal(9, 6)
  lngMin        Decimal @map("lng_min") @db.Decimal(9, 6)
  lngMax        Decimal @map("lng_max") @db.Decimal(9, 6)
  orden         Int     @db.SmallInt

  direcciones DireccionEntrega[]

  @@map("zonas_reparto")
}

model PuntoRecojo {
  id          String            @id @db.VarChar(40)
  nombre      String            @db.VarChar(60)
  nombreClave String            @unique @map("nombre_clave") @db.VarChar(60)
  direccion   String            @db.VarChar(160)
  lat         Decimal?          @db.Decimal(9, 6)
  lng         Decimal?          @db.Decimal(9, 6)
  estado      EstadoPuntoRecojo
  orden       Int               @db.SmallInt

  @@map("puntos_recojo")
}

model MetodoPago {
  id          String         @id @db.VarChar(40)
  nombre      String         @db.VarChar(40)
  nombreClave String         @unique @map("nombre_clave") @db.VarChar(40)
  nota        String         @default("") @db.VarChar(160)
  activo      Boolean        @default(true)
  tipo        TipoMetodoPago
  numero      String?        @db.VarChar(15)
  titular     String?        @db.VarChar(80)
  banco       String?        @db.VarChar(60)
  cuenta      String?        @db.VarChar(30)
  cci         String?        @db.VarChar(30)
  razonSocial String?        @map("razon_social") @db.VarChar(80)
  orden       Int            @db.SmallInt

  @@map("metodos_pago")
}

model Feriado {
  fecha  DateTime @id @db.Date
  nombre String   @db.VarChar(80)

  @@map("feriados")
}

model CategoriaPlato {
  id       String        @id @db.VarChar(64)
  nombre   String        @db.VarChar(40)
  nombreClave String     @unique @map("nombre_clave") @db.VarChar(40)
  unidad   UnidadPorcion
  base     Boolean       @default(false)
  orden    Int           @db.SmallInt
  creadaEn DateTime      @default(now()) @map("creada_en") @db.Timestamptz(3)

  platos Plato[]
  menu   PlatoDelMenu[]

  @@map("categorias_plato")
}

model Plato {
  id             String        @id @db.Uuid
  codigo         String        @unique @db.VarChar(10)
  nombre         String        @db.VarChar(80)
  nombreClave    String        @map("nombre_clave") @db.VarChar(80)
  categoriaId    String        @map("categoria_id") @db.VarChar(64)
  servicio       String        @default("almuerzo") @db.VarChar(20)
  unidad         UnidadPorcion
  precioCentimos Int           @map("precio_centimos")
  porcionFija    Int?          @map("porcion_fija") @db.SmallInt
  proteinaG      Decimal       @map("proteina_g") @db.Decimal(4, 1)
  carbohidratosG Decimal       @map("carbohidratos_g") @db.Decimal(4, 1)
  grasaG         Decimal       @map("grasa_g") @db.Decimal(4, 1)
  kcal           Int
  fotoArchivoId  String?       @map("foto_archivo_id") @db.Uuid
  fotoClave      String?       @map("foto_clave") @db.VarChar(200)
  creadoEn       DateTime      @default(now()) @map("creado_en") @db.Timestamptz(3)
  actualizadoEn  DateTime      @updatedAt @map("actualizado_en") @db.Timestamptz(3)
  eliminadoEn    DateTime?     @map("eliminado_en") @db.Timestamptz(3)

  categoria CategoriaPlato @relation(fields: [categoriaId], references: [id], onDelete: Restrict)
  enMenus   PlatoDelMenu[]

  @@index([categoriaId, codigo])
  @@index([nombreClave])
  @@map("platos")
}

model PlatoDelMenu {
  dia          DateTime @db.Date
  platoId      String   @map("plato_id") @db.Uuid
  categoriaId  String   @map("categoria_id") @db.VarChar(64)
  activo       Boolean  @default(true)
  orden        Int      @db.SmallInt
  agregadoEn   DateTime @default(now()) @map("agregado_en") @db.Timestamptz(3)
  agregadoPorId String? @map("agregado_por_id") @db.Uuid

  plato     Plato          @relation(fields: [platoId], references: [id], onDelete: Restrict)
  categoria CategoriaPlato @relation(fields: [categoriaId], references: [id], onDelete: Cascade)

  @@id([dia, platoId])
  @@index([dia, categoriaId, orden])
  @@index([platoId, dia])
  @@map("menus_dia_platos")
}

model Pedido {
  id                   String            @id @db.Uuid
  numero               Int               @unique
  codigo               String            @unique @db.VarChar(12)
  claveIdempotencia    String            @unique @map("clave_idempotencia") @db.Uuid
  clienteId            String            @map("cliente_id") @db.Uuid
  dia                  DateTime          @db.Date
  estado               EstadoPedido      @default(recibido)
  tipoEntrega          TipoEntrega       @map("tipo_entrega")
  franjaId             String            @map("franja_id") @db.VarChar(40)
  franjaEtiqueta       String            @map("franja_etiqueta") @db.VarChar(40)
  franjaInicio         String            @map("franja_inicio") @db.VarChar(5)
  franjaFin            String            @map("franja_fin") @db.VarChar(5)
  direccion            String?           @db.VarChar(120)
  referencia           String?           @db.VarChar(120)
  dptoPiso             String?           @map("dpto_piso") @db.VarChar(40)
  lat                  Decimal?          @db.Decimal(9, 6)
  lng                  Decimal?          @db.Decimal(9, 6)
  zonaId               String?           @map("zona_id") @db.VarChar(40)
  zonaNombre           String?           @map("zona_nombre") @db.VarChar(60)
  localNombre          String?           @map("local_nombre") @db.VarChar(80)
  localDireccion       String?           @map("local_direccion") @db.VarChar(160)
  localLat             Decimal?          @map("local_lat") @db.Decimal(9, 6)
  localLng             Decimal?          @map("local_lng") @db.Decimal(9, 6)
  platoNombre          String            @map("plato_nombre") @db.VarChar(80)
  platoDetalle         String            @map("plato_detalle") @db.VarChar(200)
  kcal                 Int
  proteinaG            Int               @map("proteina_g")
  carbohidratosG       Int               @map("carbohidratos_g")
  grasaG               Int               @map("grasa_g")
  cubiertos            Boolean
  alergias             String[]          @default([]) @db.VarChar(60)
  nota                 String?           @db.VarChar(300)
  cambios              String[]          @default([]) @db.VarChar(60)
  subtotalCentimos     Int               @map("subtotal_centimos")
  costoEntregaCentimos Int               @map("costo_entrega_centimos")
  totalCentimos        Int               @map("total_centimos")
  metodoPagoId         String            @map("metodo_pago_id") @db.VarChar(40)
  metodoPagoNombre     String            @map("metodo_pago_nombre") @db.VarChar(40)
  estadoPago           EstadoPago        @default(por_confirmar) @map("estado_pago")
  origenComprobante    OrigenComprobante @map("origen_comprobante")
  comprobanteArchivoId String?           @map("comprobante_archivo_id") @db.Uuid
  pagoResueltoPorId    String?           @map("pago_resuelto_por_id") @db.Uuid
  pagoResueltoEn       DateTime?         @map("pago_resuelto_en") @db.Timestamptz(3)
  motivoRechazo        String?           @map("motivo_rechazo") @db.VarChar(200)
  listoEnCocinaEn      DateTime?         @map("listo_en_cocina_en") @db.Timestamptz(3)
  listoEnCocinaPorId   String?           @map("listo_en_cocina_por_id") @db.Uuid
  repartidorId         String?           @map("repartidor_id") @db.Uuid
  asignadoEn           DateTime?         @map("asignado_en") @db.Timestamptz(3)
  entregadoEn          DateTime?         @map("entregado_en") @db.Timestamptz(3)
  version              Int               @default(0)
  creadoEn             DateTime          @default(now()) @map("creado_en") @db.Timestamptz(3)
  actualizadoEn        DateTime          @updatedAt @map("actualizado_en") @db.Timestamptz(3)

  cliente      Cliente                 @relation(fields: [clienteId], references: [id], onDelete: Restrict)
  repartidor   UsuarioEquipo?          @relation("RepartidorPedido", fields: [repartidorId], references: [id], onDelete: Restrict)
  resolvioPago UsuarioEquipo?          @relation("ResolvioPago", fields: [pagoResueltoPorId], references: [id], onDelete: Restrict)
  componentes  ComponentePedido[]
  historial    HistorialEstadoPedido[]
  comprobantes ComprobantePago[]

  @@unique([clienteId, dia])
  @@index([clienteId, dia(sort: Desc)])
  @@index([dia, estado, estadoPago])
  @@index([dia, numero(sort: Desc)])
  @@index([repartidorId, dia, estado])
  @@map("pedidos")
}

model ComponentePedido {
  id             String         @id @db.Uuid
  pedidoId       String         @map("pedido_id") @db.Uuid
  tipo           TipoComponente
  itemId         String         @map("item_id") @db.Uuid
  nombre         String         @db.VarChar(80)
  cantidad       Int            @db.SmallInt
  unidad         UnidadPorcion
  kcal           Int
  proteinaG      Int            @map("proteina_g")
  carbohidratosG Int            @map("carbohidratos_g")
  grasaG         Int            @map("grasa_g")
  precioCentimos Int            @map("precio_centimos")
  orden          Int            @db.SmallInt

  pedido Pedido @relation(fields: [pedidoId], references: [id], onDelete: Cascade)

  @@index([pedidoId, orden])
  @@map("pedidos_componentes")
}

model HistorialEstadoPedido {
  id              String       @id @db.Uuid
  pedidoId        String       @map("pedido_id") @db.Uuid
  estado          EstadoPedido
  en              DateTime     @db.Timestamptz(3)
  usuarioEquipoId String?      @map("usuario_equipo_id") @db.Uuid

  pedido        Pedido         @relation(fields: [pedidoId], references: [id], onDelete: Cascade)
  usuarioEquipo UsuarioEquipo? @relation(fields: [usuarioEquipoId], references: [id], onDelete: Restrict)

  @@index([pedidoId, en])
  @@map("pedidos_historial_estados")
}

model ComprobantePago {
  id        String            @id @db.Uuid
  pedidoId  String            @map("pedido_id") @db.Uuid
  archivoId String            @map("archivo_id") @db.Uuid
  origen    OrigenComprobante
  subidoEn  DateTime          @default(now()) @map("subido_en") @db.Timestamptz(3)

  pedido Pedido @relation(fields: [pedidoId], references: [id], onDelete: Cascade)

  @@index([pedidoId, subidoEn(sort: Desc)])
  @@map("comprobantes_pago")
}

model Notificacion {
  id             String           @id @db.Uuid
  clienteId      String           @map("cliente_id") @db.Uuid
  tipo           TipoNotificacion
  titulo         String           @db.VarChar(80)
  mensaje        String           @db.VarChar(240)
  pedidoId       String?          @map("pedido_id") @db.Uuid
  origenEventoId String?          @unique @map("origen_evento_id") @db.Uuid
  leida          Boolean          @default(false)
  creadaEn       DateTime         @default(now()) @map("creada_en") @db.Timestamptz(3)
  leidaEn        DateTime?        @map("leida_en") @db.Timestamptz(3)

  cliente Cliente @relation(fields: [clienteId], references: [id], onDelete: Cascade)

  @@index([clienteId, creadaEn(sort: Desc)])
  @@index([clienteId, leida])
  @@map("notificaciones")
}

model Reclamacion {
  id                       String          @id @db.Uuid
  numero                   String          @unique @db.VarChar(16)
  anio                     Int             @db.SmallInt
  correlativo              Int
  registradaEn             DateTime        @default(now()) @map("registrada_en") @db.Timestamptz(3)
  plazoRespuestaHasta      DateTime        @map("plazo_respuesta_hasta") @db.Date
  nombres                  String          @db.VarChar(80)
  apellidos                String          @db.VarChar(80)
  tipoDocumento            TipoDocumento   @map("tipo_documento")
  numeroDocumentoCifrado   String          @map("numero_documento_cifrado") @db.Text
  numeroDocumentoHash      String          @map("numero_documento_hash") @db.Char(64)
  domicilioCifrado         String          @map("domicilio_cifrado") @db.Text
  telefonoCifrado          String          @map("telefono_cifrado") @db.Text
  correo                   String          @db.VarChar(254)
  esMenor                  Boolean         @map("es_menor")
  representanteCifrado     String?         @map("representante_cifrado") @db.Text
  bienTipo                 TipoBien        @map("bien_tipo")
  pedidoCodigo             String?         @map("pedido_codigo") @db.VarChar(12)
  montoReclamadoCentimos   Int?            @map("monto_reclamado_centimos")
  bienDescripcion          String          @map("bien_descripcion") @db.VarChar(300)
  tipo                     TipoReclamacion
  detalle                  String          @db.VarChar(2000)
  pedidoConsumidor         String          @map("pedido_consumidor") @db.VarChar(1000)
  correoEnviadoEn          DateTime?       @map("correo_enviado_en") @db.Timestamptz(3)
  proveedorRazonSocial     String          @map("proveedor_razon_social") @db.VarChar(160)
  proveedorRuc             String          @map("proveedor_ruc") @db.VarChar(20)
  proveedorDomicilio       String          @map("proveedor_domicilio") @db.VarChar(200)

  adjuntos  AdjuntoReclamacion[]
  respuesta RespuestaReclamacion?

  @@unique([anio, correlativo])
  @@index([registradaEn(sort: Desc)])
  @@index([numeroDocumentoHash])
  @@index([plazoRespuestaHasta])
  @@map("reclamaciones")
}

model RespuestaReclamacion {
  reclamacionId   String    @id @map("reclamacion_id") @db.Uuid
  respuesta       String    @db.VarChar(4000)
  respondidaPorId String    @map("respondida_por_id") @db.Uuid
  respondidaEn    DateTime  @default(now()) @map("respondida_en") @db.Timestamptz(3)
  correoEnviadoEn DateTime? @map("correo_enviado_en") @db.Timestamptz(3)

  reclamacion   Reclamacion   @relation(fields: [reclamacionId], references: [id], onDelete: Restrict)
  respondidaPor UsuarioEquipo @relation(fields: [respondidaPorId], references: [id], onDelete: Restrict)

  @@index([respondidaPorId])
  @@map("respuestas_reclamacion")
}

model LimiteFrecuencia {
  clave    String   @id @db.VarChar(200)
  contador Int
  venceEn  DateTime @map("vence_en") @db.Timestamptz(3)

  @@index([venceEn])
  @@map("limites_frecuencia")
}

model AdjuntoReclamacion {
  id             String @id @db.Uuid
  reclamacionId  String @map("reclamacion_id") @db.Uuid
  archivoId      String @map("archivo_id") @db.Uuid
  nombreOriginal String @map("nombre_original") @db.VarChar(120)

  reclamacion Reclamacion @relation(fields: [reclamacionId], references: [id], onDelete: Restrict)

  @@index([reclamacionId])
  @@map("reclamaciones_adjuntos")
}

model CorrelativoReclamacion {
  anio   Int @id @db.SmallInt
  ultimo Int @default(0)

  @@map("correlativos_reclamacion")
}

model Archivo {
  id         String           @id @db.Uuid
  clave      String           @unique @db.VarChar(200)
  proposito  PropositoArchivo
  estado     EstadoArchivo    @default(pendiente)
  tipoOrigen String           @map("tipo_origen") @db.VarChar(40)
  bytes      Int
  subidoPor  String?          @map("subido_por") @db.Uuid
  creadoEn   DateTime         @default(now()) @map("creado_en") @db.Timestamptz(3)

  @@index([estado, creadoEn])
  @@map("archivos")
}

model EventoOutbox {
  id          String    @id @db.Uuid
  tipo        String    @db.VarChar(80)
  agregado    String    @db.VarChar(40)
  agregadoId  String    @map("agregado_id") @db.VarChar(64)
  datos       Json
  ocurridoEn  DateTime  @map("ocurrido_en") @db.Timestamptz(3)
  procesadoEn DateTime? @map("procesado_en") @db.Timestamptz(3)
  intentos    Int       @default(0)
  ultimoError String?   @map("ultimo_error") @db.VarChar(500)

  @@index([procesadoEn, ocurridoEn])
  @@map("eventos_outbox")
}

model EventoProcesado {
  eventoId    String   @map("evento_id") @db.Uuid
  manejador   String   @db.VarChar(80)
  procesadoEn DateTime @default(now()) @map("procesado_en") @db.Timestamptz(3)

  @@id([eventoId, manejador])
  @@map("eventos_procesados")
}

model EventoSeguridad {
  id        String   @id @db.Uuid
  tipo      String   @db.VarChar(40)
  usuarioId String?  @map("usuario_id") @db.Uuid
  actorId   String?  @map("actor_id") @db.Uuid
  ip        String?  @db.VarChar(64)
  agente    String?  @db.VarChar(300)
  datos     Json?
  creadoEn  DateTime @default(now()) @map("creado_en") @db.Timestamptz(3)

  @@index([usuarioId, creadoEn])
  @@index([tipo, creadoEn])
  @@map("eventos_seguridad")
}

model Auditoria {
  id        String   @id @db.Uuid
  actorId   String   @map("actor_id") @db.Uuid
  actorRol  String   @map("actor_rol") @db.VarChar(20)
  accion    String   @db.VarChar(60)
  recurso   String   @db.VarChar(40)
  recursoId String   @map("recurso_id") @db.VarChar(64)
  datos     Json?
  creadoEn  DateTime @default(now()) @map("creado_en") @db.Timestamptz(3)

  @@index([recurso, recursoId, creadoEn])
  @@index([actorId, creadoEn])
  @@map("auditoria")
}

model MetricaWeb {
  id           BigInt   @id @default(autoincrement())
  app          AppWeb
  ruta         String   @db.VarChar(512)
  nombre       String   @db.VarChar(32)
  valor        Float
  calificacion String?  @db.VarChar(20)
  creadaEn     DateTime @default(now()) @map("creada_en") @db.Timestamptz(3)

  @@index([app, nombre, creadaEn])
  @@map("metricas_web")
}
```

## 5 · SQL adicional en la migración `0001_inicial`

Se crea con `prisma migrate dev --create-only` y se agrega al final de `migration.sql`:

```sql
CREATE SEQUENCE pedido_numero_seq START WITH 1024 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE plato_codigo_seq START WITH 1 INCREMENT BY 1 NO CYCLE;

CREATE UNIQUE INDEX platos_categoria_nombre_vivo_uq
  ON platos (categoria_id, nombre_clave) WHERE eliminado_en IS NULL;

CREATE INDEX pedidos_pagos_pendientes_idx
  ON pedidos (creado_en) WHERE estado = 'recibido' AND estado_pago = 'por_confirmar';

CREATE INDEX notificaciones_no_leidas_idx
  ON notificaciones (cliente_id) WHERE leida = false;

CREATE INDEX clientes_visibles_creado_idx
  ON clientes (creado_en DESC) WHERE anonimizado_en IS NULL AND anio_nacimiento IS NOT NULL AND sexo IS NOT NULL;

ALTER TABLE configuracion ADD CONSTRAINT configuracion_unica CHECK (id = 1);
ALTER TABLE franjas ADD CONSTRAINT franjas_orden CHECK (inicio < fin);
ALTER TABLE zonas_reparto ADD CONSTRAINT zonas_caja CHECK (lat_min < lat_max AND lng_min < lng_max);
ALTER TABLE zonas_reparto ADD CONSTRAINT zonas_costo CHECK (costo_centimos BETWEEN 0 AND 5000);
ALTER TABLE platos ADD CONSTRAINT platos_precio CHECK (precio_centimos BETWEEN 1 AND 100000);
ALTER TABLE platos ADD CONSTRAINT platos_macros CHECK (proteina_g >= 0 AND carbohidratos_g >= 0 AND grasa_g >= 0 AND proteina_g + carbohidratos_g + grasa_g <= 100);
ALTER TABLE platos ADD CONSTRAINT platos_porcion CHECK (porcion_fija IS NULL OR porcion_fija BETWEEN 1 AND 5000);
ALTER TABLE pedidos ADD CONSTRAINT pedidos_totales CHECK (total_centimos = subtotal_centimos + costo_entrega_centimos AND subtotal_centimos >= 0 AND costo_entrega_centimos >= 0);
ALTER TABLE pedidos ADD CONSTRAINT pedidos_entrega CHECK ((tipo_entrega = 'delivery' AND direccion IS NOT NULL AND zona_id IS NOT NULL) OR (tipo_entrega = 'recojo' AND local_nombre IS NOT NULL));
ALTER TABLE controles_ejercicios ADD CONSTRAINT controles_duracion CHECK (duracion_min BETWEEN 5 AND 300);
ALTER TABLE reclamaciones ADD CONSTRAINT reclamaciones_correlativo CHECK (correlativo BETWEEN 1 AND 999999);
ALTER TABLE correlativos_reclamacion ADD CONSTRAINT correlativos_reclamacion_ultimo CHECK (ultimo BETWEEN 0 AND 999999);
ALTER TABLE limites_frecuencia ADD CONSTRAINT limites_frecuencia_contador CHECK (contador >= 0);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ambrosia_app') THEN
    REVOKE UPDATE, DELETE, TRUNCATE ON eventos_seguridad FROM ambrosia_app;
    REVOKE UPDATE, DELETE, TRUNCATE ON consentimientos FROM ambrosia_app;
    REVOKE UPDATE, DELETE, TRUNCATE ON reclamaciones FROM ambrosia_app;
    GRANT UPDATE (correo_enviado_en) ON reclamaciones TO ambrosia_app;
    REVOKE UPDATE, DELETE, TRUNCATE ON reclamaciones_adjuntos FROM ambrosia_app;
    REVOKE UPDATE, DELETE, TRUNCATE ON respuestas_reclamacion FROM ambrosia_app;
    GRANT UPDATE (correo_enviado_en) ON respuestas_reclamacion TO ambrosia_app;
    REVOKE DELETE, TRUNCATE ON auditoria FROM ambrosia_app;
  END IF;
  EXECUTE format('ALTER DATABASE %I SET statement_timeout = %L', current_database(), '5s');
END $;
```

- `pedido_numero_seq` da el número del pedido: `SELECT nextval('pedido_numero_seq')` con `$queryRaw`, y el código es `AM-` + número (por ejemplo `AM-1024`). Nunca se calcula con `MAX(numero)+1`, porque dos pedidos simultáneos chocarían.
- `plato_codigo_seq` da el código del plato: `PLA` + `lpad(n, 3, '0')`, y nunca se reutiliza. `GET /admin/platos/siguiente-codigo` lee `last_value + 1` sin consumirlo; si `is_called` es falso, usa `last_value`.
- En Postgres el permiso por columna es independiente del de tabla: después del `REVOKE UPDATE` de tabla, `GRANT UPDATE (correo_enviado_en)` solo deja tocar esa columna. Un `UPDATE reclamaciones SET detalle = ...` falla con `permission denied`.
- `reclamaciones.proveedor_*` guarda una copia del proveedor del día del registro (SPEC 17): si el administrador cambia la razón social, las hojas viejas no cambian.
- `respuestas_reclamacion` es la respuesta del proveedor (SPEC 17 §6.4): una por hoja, inmutable salvo `correo_enviado_en`.
- `limites_frecuencia` es el almacén compartido del throttle (SPEC 02 §6.4): sirve con varias instancias sin Redis.
- `clientes_visibles_creado_idx` sirve a `GET /admin/clientes` (SPEC 16), que solo lista clientes con perfil completo y no anonimizados.
- En producción, las migraciones corren con el rol propietario `ambrosia_owner` y la app con `ambrosia_app`, que solo tiene `SELECT`, `INSERT`, `UPDATE` y `DELETE` sobre las tablas, más los `REVOKE` de arriba. Los roles y el esquema de pg-boss se crean antes de la primera migración con `scripts/crear-roles.sql` (§5.1).

### 5.1 `scripts/crear-roles.sql`

Se corre una vez por entorno (producción, preproducción y la prueba de sistema de la SPEC 21), con un superusuario y **antes** de la primera migración, porque `0001_inicial` aplica sus `REVOKE` y `GRANT` solo si `ambrosia_app` ya existe. En desarrollo (`docker-compose.yml` de la SPEC 01) se usa un único usuario `ambrosia` y el script no hace falta.

```sql
CREATE ROLE ambrosia_owner LOGIN PASSWORD '<clave-owner>';
CREATE ROLE ambrosia_app LOGIN PASSWORD '<clave-app>';
CREATE DATABASE ambrosia OWNER ambrosia_owner;
c ambrosia
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT CONNECT ON DATABASE ambrosia TO ambrosia_app;
GRANT USAGE ON SCHEMA public TO ambrosia_app;
ALTER DEFAULT PRIVILEGES FOR ROLE ambrosia_owner IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ambrosia_app;
ALTER DEFAULT PRIVILEGES FOR ROLE ambrosia_owner IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO ambrosia_app;
CREATE SCHEMA pgboss AUTHORIZATION ambrosia_app;
ALTER ROLE ambrosia_app SET statement_timeout = '5s';
ALTER ROLE ambrosia_app SET idle_in_transaction_session_timeout = '10s';
ALTER ROLE ambrosia_owner SET statement_timeout = '0';
```

- `pg-boss` crea sus tablas en `pgboss`; por eso ese esquema es de `ambrosia_app`.
- Las migraciones de Prisma corren con `ambrosia_owner` (`DATABASE_URL` con la URL de ese rol, solo en el paso de migración); la app, con `ambrosia_app`.
- `statement_timeout` por rol cubre también las lecturas fuera de transacción (guía, punto 12). El `SET LOCAL statement_timeout` de la SPEC 02 solo lo baja dentro de una transacción concreta.

## 6 · Índices y la consulta que los usa

| Índice | Consulta (spec) |
|---|---|
| `usuarios_equipo (rol, activo, nombre)` | `GET /admin/repartidores?activos=true` y lista de usuarios por nombre (06) |
| `intentos_ingreso (correo_hash)` PK | Bloqueo de ingreso (04) |
| `clientes (google_sub)` único | `POST /sesion/google` (05) |
| `clientes (creado_en DESC)` | `GET /admin/clientes` ordenado por registro (16) |
| `clientes (nombre_clave)` | `q` de clientes (16). Con más de 10 000 clientes se pasa a `pg_trgm` |
| `sesiones (hash_refresh)` único | `/auth/refresh` (04) |
| `sesiones (familia_id)` | Revocar la familia ante reuso (04) |
| `sesiones (usuario_equipo_id, revocada_en)` | Revocar sesiones al desactivar o cambiar contraseña (04, 06) |
| `consentimientos (cliente_id, aceptado_en DESC)` | Último consentimiento en `GET /me/perfil` (09) |
| `registros_nutricionales (cliente_id, creado_en DESC)` | `GET /me/medidas`, el último (10) |
| `controles_diarios (cliente_id, fecha)` único | Control de hoy (10, 12, 13, 16) |
| `conversaciones (cliente_id, actualizada_en DESC)` | Recorte a 10 conversaciones (11) |
| `menus_dia_platos (dia, categoria_id, orden)` | Menú del día del admin y del cliente (08, 12) |
| `menus_dia_platos (plato_id, dia)` | ¿Está el plato en el menú de hoy o futuro? (08) |
| `platos (categoria_id, codigo)` | Lista de platos filtrada por categoría (08) |
| `platos_categoria_nombre_vivo_uq` | Nombre único por categoría (08) |
| `pedidos (cliente_id, dia)` único | Un pedido por día, `/me/pedidos/activo` (13) |
| `pedidos (cliente_id, dia DESC)` | `/me/pedidos?mes=`, historial del cliente en el admin y `ultimoPedidoEn` (13, 16) |
| `pedidos (dia, estado, estado_pago)` | Cocina, listos, producción, dashboard y contadores (15) |
| `pedidos (dia, numero DESC)` | `GET /admin/pedidos` del día, del más nuevo al más antiguo (15) |
| `pedidos (repartidor_id, dia, estado)` | Mis entregas y pedidos asignados (15) |
| `pedidos_pagos_pendientes_idx` parcial | `GET /admin/pagos/pendientes` y contador `pagosPorConfirmar` (14, 15) |
| `pedidos (clave_idempotencia)` único | Reintento de `POST /pedidos` (13) |
| `pedidos_componentes (pedido_id, orden)` | Detalle del pedido y producción (13, 15) |
| `pedidos_historial_estados (pedido_id, en)` | Historial y `asignadoEn` / `entregadoEn` (15) |
| `notificaciones (cliente_id, creada_en DESC)` y `notificaciones_no_leidas_idx` | `GET /me/notificaciones` con `noLeidas` (13) |
| `eventos_outbox (procesado_en, ocurrido_en)` | Publicador del outbox (02) |
| `reclamaciones (anio, correlativo)` único | Correlativo por año (17) |
| `reclamaciones (registrada_en DESC)` y `reclamaciones (plazo_respuesta_hasta)` | Lista y vencimientos de `GET /admin/reclamaciones` (17) |
| `clientes_visibles_creado_idx` parcial | `GET /admin/clientes` sin anonimizados ni perfiles incompletos (16) |
| `limites_frecuencia (vence_en)` | Limpieza de contadores vencidos del throttle (02, 18) |

Cada índice se valida en la SPEC 18 con `EXPLAIN (ANALYZE, BUFFERS)` sobre la semilla de volumen (5 000 clientes, 100 000 pedidos). En las tablas pequeñas (catálogos, configuración) no se agregan índices extra.

## 7 · Semillas

### 7.1 Catálogos fijos (`prisma/seed/catalogos.ts`, siempre, idempotente con `upsert`)

**Factores de actividad**

| Código | Nombre | Factor | Orden |
|---|---|---|---|
| `sedentario` | Sedentario | 1.200 | 1 |
| `ligero` | Actividad ligera | 1.375 | 2 |
| `moderado` | Actividad moderada | 1.550 | 3 |
| `muy_activo` | Muy activo | 1.725 | 4 |
| `extra_activo` | Extra activo | 1.900 | 5 |

Las descripciones se copian de `ambrosia-frontend/src/mock-server/calculos/gasto-energetico/factores-actividad.ts`.

**Ejercicios**: 17 en total, copiados de `ambrosia-frontend/src/mock-server/asistente/catalogo-ejercicios.ts` (id, nombre, categoría, tipo, intensidad, MET y orden).

| Categoría | Ejercicios (MET) |
|---|---|
| cardio | `caminata-suave` 2.8, `caminata-rapida` 4.3, `correr-suave` 6.0, `correr-moderado` 7.3, `correr-intenso` 9.8, `bicicleta-suave` 4.0, `bicicleta-moderada` 6.8, `natacion-moderada` 5.8, `futbol` 7.0, `baile` 5.0 |
| fuerza | `pesas-suave` 3.5, `pesas-intenso` 6.0, `funcional-moderado` 5.0, `funcional-intenso` 8.0, `maquinas-moderado` 5.0, `maquinas-intenso` 7.0, `clases-grupales` 5.5 |

**Categorías base** (`base = true`)

| id | Nombre | Unidad | Orden |
|---|---|---|---|
| `plato` | Menú | g | 1 |
| `carbohidrato` | Carbohidratos | g | 2 |
| `ensalada` | Ensaladas | g | 3 |
| `bebida` | Bebidas | ml | 4 |

**Feriados de Perú 2026** (las mismas 16 fechas de `ambrosia-frontend/src/mock-server/calculos/feriados-peru.ts`; el administrador agrega los años siguientes, SPEC 07)

| Fecha | Nombre |
|---|---|
| 2026-01-01 | Año Nuevo |
| 2026-04-02 | Jueves Santo |
| 2026-04-03 | Viernes Santo |
| 2026-05-01 | Día del Trabajo |
| 2026-06-07 | Batalla de Arica y Día de la Bandera |
| 2026-06-29 | San Pedro y San Pablo |
| 2026-07-23 | Día de la Fuerza Aérea del Perú |
| 2026-07-28 | Fiestas Patrias (Independencia del Perú) |
| 2026-07-29 | Fiestas Patrias |
| 2026-08-06 | Batalla de Junín |
| 2026-08-30 | Santa Rosa de Lima |
| 2026-10-08 | Combate de Angamos |
| 2026-11-01 | Día de Todos los Santos |
| 2026-12-08 | Inmaculada Concepción |
| 2026-12-09 | Batalla de Ayacucho |
| 2026-12-25 | Navidad |

**Configuración mínima** (`id = 1`, se crea solo si no existe; la demo la actualiza, §7.2)

| Campo | Valor |
|---|---|
| `hora_inicio_pedidos` | `08:00` |
| `hora_fin_pedidos` | `11:00` |
| `entrega_inmediata` | `min_35_45` |
| `inmediata_activa` | `false` |
| `telefono_atencion` | `123 123 123` |
| `porcion_bebida_ml` | `250` |
| `ignorar_horario` | `false` |
| `razon_social` | `[RAZÓN SOCIAL]` |
| `ruc` | `[RUC]` |
| `domicilio_fiscal` | `[DOMICILIO]` |
| `correo_atencion` | `atencion@ambrosia.pe` |
| `version_consentimiento` | `v1.0-2026-11` |

### 7.2 Demostración (`prisma/seed/demo.ts`)

Deja en la base **los mismos datos que hoy muestran los servidores mock de las dos webs**, para que el recorrido se vea igual y las SPEC 19–21 comparen pantalla por pantalla. Fuente por dominio (decisión del dueño, 28-nov-2026):

- **Datos del cliente Carlos** (perfil, medidas, dirección, pedidos y notificaciones): `ambrosia-frontend/src/mock-server/seed.ts` y `scenarios.ts`.
- **Datos operativos** (equipo, platos, menú, clientes del admin, pedidos de hoy y su historial): `ambrosia-admin/src/mock-server/seed.ts` y `seeds/*.ts`.
- **Ids y formato**: los de las specs (franja `HH:mm-HH:mm`, zona `chiclayo`, R6 de la SPEC 00).

**Cuándo corre**

- `SEMILLA_DEMO=true|false` (variable validada en `env.ts`, SPEC 01). Por defecto `true`, salvo con `NODE_ENV=production`, donde es siempre `false` y no se puede forzar.
- `pnpm db:semilla` corre catálogos (§7.1) + demo. `pnpm db:semilla --solo-catalogos` corre solo catálogos (CI de producción y despliegue, SPEC 21 §12.2).
- `SEMILLA_HOY=AAAA-MM-DD` (opcional): día que la semilla trata como "hoy". Por defecto, hoy en `America/Lima`. Las pruebas de la SPEC 21 la fijan para tener datos estables. Todas las fechas relativas de esta sección ("hoy", "hace N días") se calculan desde ese día; las horas son de Lima (`-05:00`).

**Idempotencia**

- Todos los ids de la demo son UUID fijos, generados una vez y guardados en `prisma/seed/ids-demo.ts` (`IDS_DEMO.clientes.carlos`, `IDS_DEMO.pedidos["AM-0421"]`, …). La semilla hace `upsert` por esos ids y, donde hay llave natural, por ella: `usuarios_equipo.correo`, `clientes.google_sub`, `pedidos.codigo`, `platos.codigo`.
- La demo **actualiza** la fila `configuracion` (`id = 1`) que dejó §7.1 con un `update` explícito de los campos de abajo (§7.1 solo la crea si no existe).
- Los datos relativos a "hoy" (menú, controles, pedidos de hoy, notificaciones) se reescriben en cada corrida para el `SEMILLA_HOY` vigente: se borran los del día anterior que creó la semilla (por sus `IDS_DEMO`) y se insertan los de hoy. Así la demo sirve todos los días, como el mock del admin, que se renueva cada día.
- Todo corre en una transacción con `SET LOCAL statement_timeout = '60s'`. Al terminar, `setval('pedido_numero_seq', 1024)` y `setval('plato_codigo_seq', 13)`.

**Equipo** (de `ambrosia-admin/src/mock-server/seed.ts`)

- Contraseña de todos: `Ambrosia-Demo-2026`, con hash Argon2id (parámetros de la SPEC 04). El mock del admin usa `12345`, que no se porta.

| `IDS_DEMO.equipo` | Correo | Nombre | Rol |
|---|---|---|---|
| `administrador` | `administrador@ambrosia.com` | Ana Castillo | administrador |
| `cocinero` | `cocinero@ambrosia.com` | Luis Mendoza | cocinero |
| `repartidor1` | `repartidor1@ambrosia.com` | Pedro Silva | repartidor |
| `repartidor2` | `repartidor2@ambrosia.com` | Jorge Ruiz | repartidor |
| `repartidor3` | `repartidor3@ambrosia.com` | Hugo Vega | repartidor |

**Configuración demo** (`update` de `id = 1`)

| Campo | Valor |
|---|---|
| `hora_inicio_pedidos` / `hora_fin_pedidos` | `08:00` / `11:00` |
| `entrega_inmediata` / `inmediata_activa` | `min_35_45` / `true` (solo demo, para probar la franja Inmediata) |
| `ignorar_horario` | `true` (solo demo) |
| `porcion_bebida_ml` | `250` (manda la SPEC 12; el mock del cliente usa 300) |
| `razon_social` / `ruc` / `domicilio_fiscal` | `Ambrosía Comida Casera S.A.C. (ficticio)` / `[RUC]` / `Av. Balta 1020, Chiclayo, Lambayeque` |
| `telefono_atencion` / `correo_atencion` | `123 123 123` / `atencion@ambrosia.pe` |

**Franjas**

| id | Inicio | Fin | Activa |
|---|---|---|---|
| `12:00-12:30` | 12:00 | 12:30 | sí |
| `12:30-13:00` | 12:30 | 13:00 | sí |
| `13:00-13:30` | 13:00 | 13:30 | sí |
| `13:30-14:00` | 13:30 | 14:00 | sí |
| `14:00-14:30` | 14:00 | 14:30 | no |

La franja **Inmediata** no es una fila: su id es `inmediata` y la calcula la SPEC 07 (`inicio` = hora de creación + 35 min, `fin` = + 45 min con `min_35_45`). Los pedidos la guardan copiada en `franja_id = 'inmediata'`, `franja_etiqueta = 'Inmediata'`, `franja_inicio` y `franja_fin`.

**Zonas de reparto** (las tres activas, como en el mock del admin; montos y cajas son de ejemplo hasta que el dueño confirme, pendiente P4)

| `orden` | id | Nombre | Distrito / provincia | Costo | Caja (lat mín, lat máx · lng mín, lng máx) |
|---|---|---|---|---|---|
| 1 | `jose-leonardo-ortiz` | José Leonardo Ortiz | José Leonardo Ortiz / Chiclayo | 600 | −6.765, −6.715 · −79.865, −79.820 |
| 2 | `la-victoria` | La Victoria | La Victoria / Chiclayo | 600 | −6.815, −6.785 · −79.855, −79.815 |
| 3 | `chiclayo` | Chiclayo (cercado) | Chiclayo / Chiclayo | 500 | −6.870, −6.680 · −79.920, −79.780 |

Las cajas se solapan y manda el orden (SPEC 07 §7.4): primero los dos distritos y al final el cercado, que los contiene. Todas las direcciones de la demo caen solo en la caja de `chiclayo`.

**Puntos de recojo**

| `orden` | id | Nombre | Dirección | lat, lng | Estado |
|---|---|---|---|---|---|
| 1 | `local-centro` | Local Ambrosía · Centro | Av. Balta 1020, Chiclayo | −6.7737, −79.8392 | `activo` |
| 2 | `recojo-2` | Punto de recojo 2 | Próximamente | `null` | `proximamente` |
| 3 | `recojo-3` | Punto de recojo 3 | Próximamente | `null` | `proximamente` |

El nombre y los dos `proximamente` salen del mock del admin; la dirección y las coordenadas, del mock del cliente (el admin decía "Dirección por definir").

**Métodos de pago**

| `orden` | id | Nombre | Tipo | Datos | Nota |
|---|---|---|---|---|---|
| 1 | `yape` | Yape | `billetera` | número `999 888 777`, titular "Ambrosía Comida Casera" | Pagas desde tu app Yape |
| 2 | `plin` | Plin | `billetera` | número `999 888 777`, titular "Ambrosía Comida Casera" | Pagas desde tu app de banco con Plin |
| 3 | `transferencia` | Transferencia bancaria | `transferencia` | Banco Ejemplo, cuenta `000-0000000-0-00`, CCI `000-000-000000000000-00`, razón social "Ambrosía Comida Casera S.A.C." | Desde tu banco a nuestra cuenta |

Nombre y nota siguen al cliente, que es quien los lee al pagar. El admin muestra el mismo `nombre`.

**Platos** (de `ambrosia-admin/src/mock-server/seeds/platos.ts`; `kcal` = `Math.round(4·P + 4·C + 9·G)`, SPEC 08)

Precio en céntimos por 100 g/ml, salvo con porción fija, donde es el precio de la porción (R13 de la SPEC 00). Sin fotos (`foto_archivo_id = null`, `foto_clave = null`). `unidad` se copia de la categoría (`ml` en bebidas).

| Código | Nombre | Categoría | Precio | Porción fija | P / C / G por 100 | kcal por 100 |
|---|---|---|---|---|---|---|
| `PLA001` | Seco de pollo | `plato` | 690 | — | 15.4 / 8 / 4.9 | 138 |
| `PLA002` | Lomo saltado | `plato` | 720 | — | 11.6 / 7.4 / 3.3 | 106 |
| `PLA003` | Pescado a la plancha | `plato` | 870 | — | 15 / 2.1 / 2 | 86 |
| `PLA004` | Estofado de pollo | `plato` | 660 | — | 13.4 / 8.5 / 4 | 124 |
| `PLA005` | Crema de zapallo | `plato` | 520 | — | 1 / 8 / 1 | 45 |
| `PLA006` | Arroz blanco | `carbohidrato` | 400 | — | 3 / 28 / 0 | 124 |
| `PLA007` | Camote sancochado | `carbohidrato` | 420 | — | 2 / 20 / 0 | 88 |
| `PLA008` | Quinua cocida | `carbohidrato` | 600 | — | 4 / 21 / 2 | 118 |
| `PLA009` | Ensalada mediana | `ensalada` | 300 | 150 g | 1 / 3.3 / 0 | 17 |
| `PLA010` | Ensalada grande | `ensalada` | 500 | 300 g | 1 / 3.3 / 0 | 17 |
| `PLA011` | Chicha morada con stevia | `bebida` | 160 | — | 0 / 3 / 0 | 12 |
| `PLA012` | Limonada con stevia | `bebida` | 140 | — | 0 / 2 / 0 | 8 |
| `PLA013` | Maracuyá natural | `bebida` | 160 | — | 1 / 11 / 0 | 48 |

**Menú de hoy** (de `ambrosia-admin/src/mock-server/seeds/menu-del-dia.ts`; `orden` = posición en la lista)

| Categoría | Platos en orden (activo) |
|---|---|
| `plato` | Seco de pollo · Lomo saltado · Pescado a la plancha (**inactivo**) · Estofado de pollo |
| `carbohidrato` | Arroz blanco · Camote sancochado · Quinua cocida |
| `ensalada` | Ensalada mediana · Ensalada grande |
| `bebida` | Chicha morada con stevia · Limonada con stevia · Maracuyá natural |

Crema de zapallo queda en el catálogo pero no en el menú de hoy. `agregado_por_id` = administrador.

**Clientes**

Reglas comunes:

- `anio_nacimiento` = año de `SEMILLA_HOY` − edad. Teléfono cifrado con `CifradorPii` y `telefono_hash` con su HMAC (SPEC 09).
- Correo `<nombre>.<apellido>@example.com` (dominio reservado, sin tildes) y `google_sub = "demo-<id>"`, salvo Carlos.
- Consentimiento `v1.0-2026-11`, plataforma `web`, aceptado el día de registro.
- Cada cliente con plan tiene un registro nutricional y su plan **calculados con los servicios de la SPEC 10** a partir de los datos de la tabla, no copiados a mano. Por eso `imc` y `almuerzoKcal` salen de las fórmulas y no son los números fijos del mock del admin.
- Objetivos: el backend no tiene "mantener" (SPEC 10). El `mantener_peso` del mock del admin se siembra como `bajar_5_3m` (el admin lo muestra como `bajar_peso`) y `subir_peso` como `ganar_musculo` (`subir_peso`).
- `comidas_por_dia = 3` para todos (`COMIDAS_POR_DIA` de la SPEC 10). El mock del admin traía 3, 4 o 5; ese dato no existe en el backend.
- Todos los que tienen pedido hoy tienen **control de hoy**, porque `POST /pedidos` lo exige (SPEC 13, `SinControlDeHoy`). El control no tiene ejercicios, salvo el de Carlos. Su estrategia de proteína es `normal`.
- El mock del admin no trae nivel de actividad: el de la tabla se fija aquí. Tampoco trae báscula: nadie la tiene.
- Ninguno tiene conversaciones del asistente; las pruebas que las necesitan las crean (SPEC 21).

| `IDS_DEMO.clientes` | Nombre | Edad · sexo | Talla · peso | Actividad · objetivo | Alergias · no me gusta | Teléfono | Registro |
|---|---|---|---|---|---|---|---|
| `carlos` | Carlos Ramírez (`carlos.ramirez@gmail.com`, `google_sub = "demo-carlos"`) | 53 · masculino | 180 cm · 85 kg | sedentario · `bajar_15_12m` | Lechuga · Cebolla | 987000001 | 2026-08-14 09:00 |
| `rosa` | Rosa Díaz | 41 · femenino | 160 · 68 | ligero · `bajar_5_3m` | Mariscos, Lácteos · Pescado | 987000101 | 2026-09-02 11:20 |
| `lucia` | Lucía Torres | 28 · femenino | 165 · 58 | moderado · `ganar_musculo` | — · Menestras | 987000102 | 2026-09-18 16:45 |
| `diego` | Diego Paredes | 22 · masculino | 180 · 74 | muy_activo · `ganar_musculo` | Gluten · — | 987000103 | 2026-10-01 08:10 |
| `maria` | María López | 52 · femenino | 158 · 75 | sedentario · `bajar_10_6m` | Huevo · Zapallo, Betarraga | 987000104 | 2026-10-09 13:00 |
| `jorge` | Jorge Salazar | 45 · masculino | 170 · 90 | ligero · `bajar_15_12m` | — · Pescado | 987000105 | 2026-10-12 10:05 |
| `ana` | Ana Cruz | 31 · femenino | 168 · 62 | moderado · `bajar_5_3m` | Soya · — | 987000106 | 2026-10-15 17:30 |
| `pedro` | Pedro Vásquez | 38 · masculino | 178 · 85 | ligero · `bajar_5_3m` | — · Culantro | 987000107 | 2026-10-20 09:40 |
| `sofia` | Sofía Mendoza | 26 · femenino | 162 · 55 | moderado · `bajar_5_3m` | Frutos secos · — | 987000108 | 2026-10-27 12:15 |
| `luis` | Luis Herrera | 49 · masculino | 172 · 95 | sedentario · `bajar_25_12m` | — · Pollo | 987000109 | 2026-11-03 15:00 |
| `valeria` | Valeria Rojas | 24 · femenino | 170 · 60 | moderado · `ganar_musculo` | Pescado · Ají | 987000110 | 2026-11-10 08:50 |
| `miguel` | Miguel Quispe | 57 · masculino | 168 · 79 | ligero · `bajar_5_3m` | — · — | 987000111 | 2026-11-15 14:25 |
| `raul` | Raúl Chávez (nuevo) | 36 · masculino | 176 · 80 | ligero · `bajar_10_6m` | — · — | 987000112 | 2026-11-18 10:00 |
| `carmen` | Carmen Vílchez (nueva) | 45 · femenino | 163 · 70 | sedentario · `bajar_5_3m` | Lácteos · — | 987000113 | 2026-11-20 11:30 |
| `elena` | Elena Paz (nueva) | 31 · femenino | 158 · 54 | moderado · `ganar_musculo` | — · Hígado | 987000114 | 2026-11-22 09:15 |
| `anaSinPlan` | Ana Sin Plan | 30 · femenino | — | sin registro nutricional ni plan | — · — | 987000115 | 2026-11-25 18:00 |

- **Carlos** sigue al mock del cliente:
  - 85 kg y no 85.5, porque `peso_kg` es `SmallInt` (R14).
  - Sin báscula. Control de hoy con estrategia de proteína `alta` y un ejercicio: `correr-moderado`, 60 min.
  - Dirección `Av. Luis Gonzales 1250`, referencia `Frente al parque`, lat −6.7686, lng −79.8456, zona `chiclayo`.
  - Los datos distintos del mock del admin (34 años, 175 cm, 82 kg, Maní) no se portan.
- **Raúl, Carmen y Elena** son nuevos. Existen porque el mock del admin repite clientes en los pedidos de hoy (Carlos 421 y 411, Rosa 422 y 410, Ana Cruz 417 y 413) y la base exige `UNIQUE (cliente_id, dia)`. El pedido de hoy de Carlos es `AM-1024` (mock del cliente), así que sus dos pedidos del admin pasan a otros clientes: `AM-0421` a Valeria, que no tenía pedido hoy, y `AM-0411` a Raúl. `AM-0410` pasa a Carmen y `AM-0413` a Elena.
- **Ana Sin Plan** tiene el perfil completo y no tiene registro, plan ni control. Así el admin la lista con `imc`, `objetivo`, `tallaCm`, `pesoKg` y `comidasPorDia` en `null` (SPEC 16 R2, SPEC 20).
- Las direcciones guardadas de los clientes con delivery hoy son las de su pedido. Los clientes con recojo no tienen dirección.

**Pedidos de hoy** (15: `AM-1024` + los 14 del mock del admin)

`AM-1024` (Carlos, del mock del cliente):
- Hora 10:30, delivery a su dirección, franja `12:30-13:00`, Yape.
- Estado `en_cocina`, pago `confirmado`, cubiertos sí.
- Componentes: Seco de pollo, Arroz blanco (el mock del cliente decía "menestras"), Chicha morada con stevia y Ensalada mediana. Los gramos, las kcal, los macros y los precios los calcula `ServicioPorcion` (SPEC 12) con el control de hoy de Carlos, igual que `POST /pedidos`.

Los 14 del mock del admin (`ambrosia-admin/src/mock-server/seeds/pedidos.ts`):
- Los gramos son los del mock.
- Precio de cada parte, macros y totales con las fórmulas de la SPEC 12 §4.4: precio por 100 redondeado a 10 céntimos, porción fija a su precio, kcal 4/4/9, `Math.round` de las sumas.
- Envío de 500 en delivery (zona `chiclayo`) y 0 en recojo.
- Por eso los totales no son los números fijos del mock (por ejemplo 2190 en `AM-0421`); los de abajo son los que deben salir.

| Código | Cliente | Hora | Entrega · franja | Estado · pago | Componentes | Subtotal + envío = total | kcal · P/C/G | Nota |
|---|---|---|---|---|---|---|---|---|
| `AM-0421` | Valeria Rojas | 10:05 | delivery · inmediata 10:40–10:50 · Calle Torres Paz 845, Chiclayo («Puerta de madera», -6.7752, -79.8401) | recibido · por_confirmar · Yape | Seco de pollo 260 g + Arroz blanco 110 g + Chicha morada con stevia 250 ml + Ensalada mediana 150 g | 2930 + 500 = **3430** | 550 · 45/64/13 | Tocar el timbre dos veces. |
| `AM-0422` | Rosa Díaz | 10:12 | recojo · 12:30-13:00 · Local Ambrosía · Centro | recibido · por_confirmar · Plin | Pescado a la plancha 230 g + Camote sancochado 130 g + Ensalada grande 300 g | 3050 + 0 = **3050** | 365 · 40/41/5 | — |
| `AM-0423` | Lucía Torres | 10:20 | delivery · 13:00-13:30 · Calle San José 456, Chiclayo («Casa verde de dos pisos», -6.7719, -79.8389) | recibido · por_confirmar · Transferencia bancaria | Lomo saltado 300 g + Arroz blanco 150 g + Maracuyá natural 250 ml | 3160 + 500 = **3660** | 623 · 42/92/10 | — |
| `AM-0420` | Diego Paredes | 09:40 | delivery · 12:00-12:30 · Av. Balta 1234, Chiclayo («Frente al grifo», -6.77, -79.8405) | recibido · rechazado («El monto de la captura no coincide.») · Yape | Estofado de pollo 280 g + Quinua cocida 120 g + Ensalada mediana 150 g | 2870 + 500 = **3370** | 513 · 44/54/14 | — |
| `AM-0419` | María López | 09:30 | delivery · 12:30-13:00 · Av. Luis Gonzales 890, Chiclayo («Al costado de la botica», -6.769, -79.847) | recibido · confirmado · Yape | Pescado a la plancha 220 g + Camote sancochado 140 g + Limonada con stevia 250 ml + Ensalada mediana 150 g | 3150 + 500 = **3650** | 359 · 37/43/4 | Sin sal, por favor. |
| `AM-0418` | Jorge Salazar | 09:22 | recojo · 12:00-12:30 · Local Ambrosía · Centro | recibido · confirmado · Plin | Seco de pollo 240 g + Arroz blanco 100 g | 2060 + 0 = **2060** | 454 · 40/47/12 | — |
| `AM-0417` | Ana Cruz | 09:10 | delivery · 12:00-12:30 · Calle Elías Aguirre 702, Chiclayo («Portón negro», -6.7745, -79.842) | en_cocina · confirmado · Transferencia bancaria | Lomo saltado 270 g + Quinua cocida 110 g + Chicha morada con stevia 250 ml + Ensalada mediana 150 g | 3300 + 500 = **3800** | 471 · 37/56/11 | — |
| `AM-0416` | Pedro Vásquez | 09:02 | recojo · 12:30-13:00 · Local Ambrosía · Centro | en_cocina · confirmado · Yape | Estofado de pollo 300 g + Arroz blanco 140 g | 2540 + 0 = **2540** | 544 · 44/65/12 | — |
| `AM-0415` | Sofía Mendoza | 08:50 | delivery · 12:00-12:30 · Av. Sáenz Peña 321, Chiclayo («Edificio azul, piso 2», -6.7728, -79.8372) | en_cocina (listo en cocina) · confirmado · Plin | Pescado a la plancha 210 g + Camote sancochado 120 g + Maracuyá natural 250 ml + Ensalada grande 300 g | 3230 + 500 = **3730** | 459 · 39/66/4 | Entregar en recepción. |
| `AM-0414` | Luis Herrera | 08:44 | recojo · 12:00-12:30 · Local Ambrosía · Centro | listo_para_recoger · confirmado · Yape | Seco de pollo 250 g + Arroz blanco 120 g + Limonada con stevia 250 ml | 2560 + 0 = **2560** | 513 · 42/59/12 | — |
| `AM-0413` | Elena Paz | 08:30 | delivery · inmediata 09:05–09:15 · Calle Elías Aguirre 702, Chiclayo («Portón negro», -6.7745, -79.842) | en_camino (listo en cocina) · repartidor 1 · confirmado · Yape | Lomo saltado 260 g + Arroz blanco 120 g + Ensalada mediana 150 g | 2650 + 500 = **3150** | 449 · 35/58/9 | — |
| `AM-0412` | Miguel Quispe | 08:20 | delivery · 12:00-12:30 · Av. Bolognesi 1500, Chiclayo («Frente al colegio», -6.7781, -79.8445) | en_camino (listo en cocina) · repartidor 2 · confirmado · Transferencia bancaria | Estofado de pollo 290 g + Camote sancochado 130 g + Chicha morada con stevia 250 ml | 2860 + 500 = **3360** | 503 · 41/58/12 | — |
| `AM-0411` | Raúl Chávez | 08:05 | delivery · inmediata 08:40–08:50 · Av. Balta 1234, Chiclayo («Frente al grifo», -6.77, -79.8405) | entregado (listo en cocina) · repartidor 1 · confirmado · Plin | Seco de pollo 250 g + Arroz blanco 100 g | 2130 + 500 = **2630** | 468 · 42/48/12 | — |
| `AM-0410` | Carmen Vílchez | 07:55 | recojo · 12:00-12:30 · Local Ambrosía · Centro | entregado · confirmado · Yape | Pescado a la plancha 200 g + Quinua cocida 100 g + Maracuyá natural 250 ml + Ensalada mediana 150 g | 3040 + 0 = **3040** | 437 · 38/58/6 | — |

Repartidor 1 = Pedro Silva y repartidor 2 = Jorge Ruiz. "Listo en cocina" = delivery con `listo_en_cocina_en` y todavía sin repartidor, o ya en camino o entregado.

Reglas de los 15 pedidos de hoy (copiadas del mock del admin):

- `creado_en` = `SEMILLA_HOY` + hora. `clave_idempotencia` = UUID fijo de `IDS_DEMO`. Cubiertos sí. Alergias copiadas del cliente.
- **Historial de estados**:
  - Secuencia delivery: `recibido` → `en_cocina` → `en_camino` → `entregado`. Recojo: `recibido` → `en_cocina` → `listo_para_recoger` → `entregado`.
  - Hasta el estado actual, cada paso es 12 min después del anterior.
  - Quién hace cada paso:
    - `recibido`: sin usuario;
    - `en_cocina` y `listo_para_recoger`: cocinero;
    - `en_camino`: administrador;
    - `entregado`: el repartidor en delivery, el administrador en recojo.
  - `asignado_en` = hora de `en_camino`; `entregado_en` = hora de `entregado`; `listo_en_cocina_en` = `creado_en` + 30 min, con `listo_en_cocina_por_id` = cocinero.
- **Pago**: los `confirmado` y `rechazado` los resuelve el administrador 4 min después de `creado_en` (`pago_resuelto_por_id`, `pago_resuelto_en`).
- **Comprobante**: cada pedido tiene un `archivos` (`proposito = comprobante_pago`, `estado = listo`) y su fila en `comprobantes_pago` (`origen = captura_pago`).
  - La imagen es `prisma/seed/assets/comprobante-demo.png`, procesada a WebP con `ProcesadorImagenes` (SPEC 02), una sola vez, con la misma clave para todos.
  - El mock dibujaba un SVG con el método y el monto; no se porta.

**Pedidos anteriores de Carlos** (del mock del cliente; todos `entregado`, pago `confirmado`)

| Código | Hace | Plato | Carbohidrato | Bebida | Ensalada | Cubiertos | Entrega · franja | Método |
|---|---|---|---|---|---|---|---|---|
| `AM-1023` | 1 día | Lomo saltado | Arroz blanco | Limonada con stevia | Ensalada mediana | sí | delivery · `13:00-13:30` | Plin |
| `AM-1022` | 2 días | Pescado a la plancha | Camote sancochado | Limonada con stevia | Ensalada mediana | no | recojo · `12:00-12:30` | Yape |
| `AM-1021` | 3 días | Seco de pollo | Arroz blanco | Chicha morada con stevia | Ensalada mediana | sí | delivery · `12:30-13:00` | Yape |
| `AM-1020` | 5 días | Lomo saltado | Camote sancochado | Maracuyá natural | Ensalada mediana | sí | delivery · `13:30-14:00` | Transferencia bancaria |
| `AM-1019` | 6 días | Seco de pollo | Arroz blanco | — | Ensalada mediana | sí | recojo · `12:00-12:30` | Plin |

- El mock del cliente usaba ítems que no existen en el catálogo del admin. Se traducen así:
  - `menestras` y `arroz` → Arroz blanco;
  - `papa` y `yuca` → Camote sancochado;
  - `agua-de-cebada` → Limonada con stevia;
  - `ensalada-fresca` → Ensalada mediana.
- Gramos y totales: `ServicioPorcion` con la meta de almuerzo del mock (`almuerzoKcal` 980, 826, 1075, 912 y 826). Hora de creación 10:30. Historial completo hasta `entregado` con la regla de arriba.
- `entregado_en` = día + 13:10.

**Historial de los demás clientes** (del mock del admin, `historialDe` de `seeds/clientes.ts`)

| Cliente | Pedidos anteriores | Códigos |
|---|---|---|
| Rosa Díaz | 4 | `AM-0880` … `AM-0877` |
| Lucía Torres | 3 | `AM-0860` … `AM-0858` |
| Diego Paredes | 5 | `AM-0840` … `AM-0836` |
| María López | 6 | `AM-0820` … `AM-0815` |
| Jorge Salazar | 2 | `AM-0800`, `AM-0799` |
| Ana Cruz | 3 | `AM-0780` … `AM-0778` |
| Pedro Vásquez | 1 | `AM-0760` |
| Sofía Mendoza | 2 | `AM-0740`, `AM-0739` |
| Luis Herrera | 2 | `AM-0720`, `AM-0719` |
| Miguel Quispe | 1 | `AM-0680` |

En total son 29 pedidos. Valeria, Raúl, Carmen, Elena y Ana Sin Plan no tienen historial. Los 7 pedidos de Carlos del mock del admin (`AM-0900` … `AM-0894`) no se portan, porque los suyos son los del cliente.

Reglas del historial de los demás clientes:
- **Código:** `AM-(900 − 20·i − posición)`, donde `i` es el índice del cliente en `CLIENTES_DEMO` (Rosa 1 … Miguel 11) y la posición empieza en 0.
- **Fecha:** hace `8 + 2·posición + (i mod 2)` días a las 13:10, con `creado_en` a las 10:30 de ese día. El mock usaba fechas fijas de octubre; aquí son relativas, para que ningún pedido quede antes del registro del cliente ni choque con `UNIQUE (cliente_id, dia)`.
- **Plato:** `PLATOS[(i + posición) mod 4]`, con la lista Seco de pollo · Lomo saltado · Pescado a la plancha · Estofado de pollo. Se sirve 250 g con Arroz blanco 120 g, sin bebida ni ensalada.
- **Entrega y pago:** recojo en `local-centro`, franja `12:30-13:00`, Yape, `entregado` y `confirmado`.
- **Totales:**

| Componentes | Total (recojo) | kcal · P/C/G |
|---|---|---|
| Seco de pollo 250 g + Arroz blanco 120 g | 2210 | 493 · 42/54/12 |
| Lomo saltado 250 g + Arroz blanco 120 g | 2280 | 413 · 33/52/8 |
| Pescado a la plancha 250 g + Arroz blanco 120 g | 2660 | 365 · 41/39/5 |
| Estofado de pollo 250 g + Arroz blanco 120 g | 2130 | 458 · 37/55/10 |

**Comentarios** (SPEC 16 R8: son las notas de los pedidos)

- Textos, en este orden (`comentariosDe` del mock del admin):
  1. "Pidió menos sal en el plato de fondo."
  2. "Prefiere la porción de carbohidrato en camote."
  3. "Consultó por el plan de control de peso."
  4. "Llegó tarde la entrega, se le avisó a reparto."
  5. "Pidió cambiar el arroz por quinua."
  6. "Solicita ensalada sin cebolla."
- El cliente `i` recibe el texto `(i + posición) mod 6` en `nota` de sus pedidos anteriores, del más reciente al más antiguo, hasta la cantidad del mock.
- Cantidades: Carlos 6 (sus 5 anteriores y `AM-1024`), Rosa 3, Lucía 2, Diego 1, María 4, Ana Cruz 3, Pedro 1, Sofía 1 y Luis 2. Suman 23. Con las 3 notas de los pedidos de hoy (`AM-0421`, `AM-0419` y `AM-0415`) son 26 comentarios, igual que el mock.
- Ana Cruz y Pedro tenían 5 y 2 comentarios en el mock. Aquí tienen 3 y 1, porque no tienen más pedidos anteriores donde dejar la nota.

**Notificaciones de Carlos** (del mock del cliente)

| Tipo | Título | Mensaje | Creada | Leída |
|---|---|---|---|---|
| `general` | Bienvenido a Ambrosía | Haz tu Control Diario Calórico cada mañana para desbloquear el menú del día. | hace 24 h | sí |
| `menu` | Ya está el menú de hoy | Seco de pollo, lomo saltado y estofado de pollo. Pide hasta las 11:00 a. m. | hace 90 min | no |

El mensaje del menú cambia respecto del mock: el mock nombraba el pescado, que hoy está inactivo.

**Semilla de volumen**: no es parte de la demo. Es `prisma/seed/volumen.ts`, de la SPEC 18 §3: 5 000 clientes y 100 000 pedidos para `EXPLAIN ANALYZE` y pruebas de carga.

### 7.3 `pnpm admin:crear`

`scripts/crear-administrador.ts --correo <c> --nombre <n>`:
1. Valida el correo y el nombre.
2. Pide la contraseña por la terminal sin mostrarla (12–128 caracteres, dos veces).
3. Crea el usuario con rol `administrador`.
4. Registra `USUARIO_CREADO` con `actorId = null`.

Si el correo ya existe, termina con código 1 sin cambios. No hay ningún usuario con contraseña por defecto en producción.

## 8 · Rendimiento (guía)

| # | Punto | Cómo |
|---|---|---|
| 17 | Índices | Tabla §6, validada con `EXPLAIN ANALYZE` |
| 24 | Columnas | Tablas anchas (`pedidos`) leídas siempre con `select` explícito. La captura no está en `pedidos`, está en `archivos` |
| 08 | N+1 | `relationJoins` habilitado para que `include` haga un solo `JOIN` |
| 25 | Pool | `connection_limit=10` |

## 9 · Seguridad

- Datos personales cifrados: `telefono_cifrado`, `numero_documento_cifrado`, `domicilio_cifrado` y `representante_cifrado`.
- Tablas inmutables con `REVOKE`.
- Restricciones `CHECK` como última barrera de las reglas de dinero y entrega.
- Correos de clientes en claro: se necesitan para enviar copias. Nunca van a los logs.

## 10 · Uso en las webs

Ninguno directo. La semilla demo deja las dos webs con los mismos datos que hoy muestran sus mocks, para comparar pantalla por pantalla en las SPEC 19–21.

## 11 · Pruebas

**Integración** (`test/integration/esquema.int-spec.ts`)
- `pedidos (cliente_id, dia)` único: un segundo pedido del mismo día falla con `P2002`.
- `pedidos_totales`: un total que no cuadra falla.
- `pedido_numero_seq`: 50 `nextval` concurrentes dan 50 números distintos.
- `platos_categoria_nombre_vivo_uq`: se puede reutilizar el nombre de un plato eliminado.
- La semilla corre dos veces sin duplicar (mismos conteos y mismos ids).
- Conteos de la demo con `SEMILLA_HOY` fijo:
  - 5 usuarios del equipo, 5 franjas, 3 zonas, 3 puntos y 3 métodos;
  - 13 platos y 12 entradas de menú hoy (1 inactiva);
  - 16 clientes, 15 con plan y 15 con control hoy;
  - 49 pedidos: 15 de hoy, 5 anteriores de Carlos y 29 anteriores de los demás;
  - 26 pedidos con nota y 2 notificaciones.
- Etapas de hoy en el admin (SPEC 15): 3 por confirmar, 1 rechazado, 2 por preparar, 2 en cocina más `AM-1024`, 2 listos, 2 en camino y 2 entregados.
- `GRANT UPDATE (correo_enviado_en)`: con el rol `ambrosia_app`, `UPDATE reclamaciones SET correo_enviado_en = now()` funciona y `UPDATE reclamaciones SET detalle = 'x'` falla con `42501`.
- `statement_timeout`: con el rol `ambrosia_app` y sin transacción, `SELECT pg_sleep(6)` falla con `57014`.
- `limites_frecuencia`: el `CHECK` rechaza un contador negativo.

**`admin:crear`**
- Crea un administrador.
- Con un correo repetido sale con código 1.

## 12 · Criterios de aceptación

1. `pnpm db:migrar` crea todo desde cero, y `pnpm prisma migrate diff` no muestra diferencias con el esquema.
2. `pnpm db:semilla` deja exactamente los datos de §7 (tablas de §7.2), y una segunda ejecución no los duplica.
5. Con `SEMILLA_DEMO=true`, las dos webs muestran los mismos datos que sus mocks. Las diferencias permitidas están listadas en §7.2: totales calculados, Carlos del mock del cliente, tres clientes nuevos, objetivos sin "mantener" y comentarios de Ana Cruz y Pedro.
6. Ninguna otra spec agrega una migración de esquema (§14).
3. Las pruebas de §11 pasan.
4. La tabla §6 no tiene ningún índice sin consulta que lo use.

## 13 · Supuestos

- `relationJoins` está en vista previa en Prisma 6. Si al instalar ya es estable, se quita de `previewFeatures`.
- `porcion_bebida_ml` vive en la configuración. La porción de ensalada sale de `platos.porcion_fija`.
- Las tres zonas de la demo están activas, como en el mock del admin. Sus montos y cajas son de ejemplo hasta que el dueño confirme los reales (pendiente P4).
- Los totales de los pedidos demo salen de los precios por 100 g del catálogo (R13). Si el dueño cambia precios, la semilla los recalcula.
- `Plato.unidad` se copia de la categoría al guardar (desnormalización intencional para producción y porciones).

## 14 · Migraciones posteriores

El esquema de §4 y el SQL de §5 son la migración `0001_inicial` y contienen **todo** el esquema de v1 (incluidos `sesiones.iniciada_en` de la SPEC 04, `imc Decimal(7,1)` de la SPEC 10 y `reclamaciones.proveedor_*` y `respuestas_reclamacion` de la SPEC 17). Ninguna spec 04–21 agrega otra migración de esquema.

Prisma crea la carpeta con su marca de fecha delante (`pnpm prisma migrate dev --name <nombre>` → `prisma/migrations/<fecha>_<nombre>/`).

| Nombre lógico | Spec | Cambio | Por qué |
|---|---|---|---|
| `00NN_perf_<nombre>` (las que hagan falta) | 18 §3 | Índices nuevos o cambiados que un `EXPLAIN (ANALYZE, BUFFERS)` justifique. Cada uno se anota también en §6 con la consulta que lo usa y el antes y el después | Regla de la guía: primero se mide |

Además hay cambios de **datos** sin cambio de esquema, que no llevan número fijo:

- Cambio de `configuracion.version_consentimiento` cuando cambian los textos legales (SPEC 07 §13 y SPEC 09 §13), junto con `VERSION_CONSENTIMIENTO` en el contrato de la web.
- Cambios de los catálogos `factores_actividad` y `ejercicios` (SPEC 10 S-10.7), por semilla o migración de datos.

Prueba (§11): después de aplicar todas las migraciones sobre una base vacía, `pnpm prisma migrate diff` no muestra diferencias con `prisma/schema.prisma`.