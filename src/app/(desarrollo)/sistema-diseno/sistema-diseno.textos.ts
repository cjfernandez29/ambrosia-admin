export const textosSistemaDiseno = {
  metadataTitulo: "Sistema de diseño · Ambrosía Admin",
  titulo: "Sistema de diseño",
  descripcion:
    "Piezas compartidas de la web de administración. Revisa cada una a 375, 768, 1280 y 1536 px.",
  accion: "Acción principal",
  secciones: {
    indicadores: "Indicadores",
    estados: "Estados del pedido",
    insignias: "Insignias y etiquetas",
    filtros: "Filtros y búsqueda",
    interruptor: "Interruptor",
    tabla: "Tabla paginada",
    bloqueo: "Aviso de bloqueo",
  },
  indicadores: {
    pedidos: { etiqueta: "Pedidos de hoy", valor: "24", detalle: "9 entregados" },
    ventas: {
      etiqueta: "Ventas de hoy",
      valor: "S/ 412.60",
      detalle: "Suma de los pagos ya confirmados",
    },
    pagos: {
      etiqueta: "Pagos por confirmar",
      valor: "3",
      enlace: "Revisar pagos",
    },
  },
  etapas: {
    pago_por_confirmar: "Pago por confirmar",
    pago_rechazado: "Pago rechazado",
    por_preparar: "Por preparar",
    en_cocina: "En cocina",
    listo_para_entregar: "Listo",
    en_camino: "En camino",
    entregado: "Entregado",
  },
  insignia: "pagos por confirmar",
  alergias: ["Lechuga", "Maní"],
  pista: { etiqueta: "NOTA", texto: "Pidió quitar la cebolla del plato." },
  filtros: {
    etiqueta: "Filtros por estado",
    opciones: [
      { valor: "todos", etiqueta: "Todos", cantidad: 24 },
      { valor: "por_preparar", etiqueta: "Por preparar", cantidad: 6 },
      { valor: "en_cocina", etiqueta: "En cocina", cantidad: 4 },
      { valor: "entregado", etiqueta: "Entregado", cantidad: 9 },
    ],
  },
  buscador: { etiqueta: "Buscar pedido", marcador: "Buscar por código o cliente" },
  interruptor: "Seco de pollo",
  tabla: {
    titulo: "Pedidos de ejemplo",
    vacio: "No hay pedidos con estos filtros.",
    unidad: "pedidos",
    columnas: { codigo: "Código", cliente: "Cliente", plato: "Plato", total: "Total" },
    clientes: ["Carlos Ramírez", "Rosa Díaz", "Lucía Torres", "Diego Paredes", "María López"],
    platos: ["Seco de pollo", "Lomo saltado", "Pescado a la plancha"],
  },
  bloqueo: {
    titulo: "Suscripciones",
    texto: "Este módulo todavía no está disponible porque aún no hay planes de suscripción.",
  },
} as const;
