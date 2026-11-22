export const textosDashboard = {
  titulo: "Dashboard",
  cargando: "Cargando el resumen del día",
  errorCarga: {
    titulo: "No pudimos cargar el resumen",
    texto: "Revisa tu conexión e inténtalo de nuevo.",
  },
  indicadores: {
    pedidos: {
      etiqueta: "Pedidos de hoy",
      detalle: (entregados: number) => `${entregados} entregados`,
    },
    ventas: { etiqueta: "Ventas de hoy", detalle: "Suma de los pagos ya confirmados" },
    pagos: { etiqueta: "Pagos por confirmar", enlace: "Revisar pagos" },
  },
  porEstado: {
    titulo: "Pedidos por estado",
    verPedidos: (estado: string, cantidad: number) => `Ver pedidos ${estado}: ${cantidad}`,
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
  porFranja: {
    titulo: "Pedidos por horario de entrega",
    vacio: "Todavía no hay pedidos hoy.",
    barra: (franja: string, cantidad: number) =>
      cantidad === 1 ? `${franja}: 1 pedido` : `${franja}: ${cantidad} pedidos`,
  },
  platos: {
    titulo: "Platos más pedidos",
    vacio: "Todavía no hay pedidos hoy.",
    barra: (plato: string, cantidad: number) =>
      cantidad === 1 ? `${plato}: 1 pedido` : `${plato}: ${cantidad} pedidos`,
  },
} as const;
