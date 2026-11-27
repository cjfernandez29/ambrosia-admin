export const textosSeguimientoEntregas = {
  titulo: "Pedidos asignados",
  descripcion: "Los pedidos de hoy que ya tomó un repartidor y en qué estado están.",
  cargando: "Cargando los pedidos asignados",
  errorCarga: {
    titulo: "No pudimos cargar los pedidos asignados",
    texto: "Revisa tu conexión e inténtalo otra vez.",
  },
  indicadores: {
    enCamino: "En camino",
    entregados: "Entregados",
  },
  filtros: {
    etiqueta: "Filtrar por repartidor",
    todos: "Todos",
  },
  vacioDelDia: "Todavía no hay pedidos asignados hoy.",
  vacio: "Este repartidor no tiene pedidos asignados hoy.",
  estados: {
    en_camino: "En camino",
    entregado: "Entregado",
  },
  tabla: {
    titulo: "Pedidos asignados de hoy",
    unidad: "pedidos",
    verPedido: (codigo: string) => `Ver el pedido ${codigo}`,
    sinDireccion: "Sin dirección",
    sinHora: "—",
    columnas: {
      codigo: "Pedido",
      cliente: "Cliente",
      direccion: "Dirección",
      franja: "Franja",
      repartidor: "Repartidor",
      estado: "Estado",
      asignado: "Asignado",
      entregado: "Entregado",
    },
  },
} as const;
