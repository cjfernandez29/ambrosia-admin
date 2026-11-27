export const textosEntregas = {
  asignar: {
    titulo: "Asignar entregas",
    descripcion:
      "Aquí llegan los pedidos que cocina ya terminó de preparar. Los de recojo se marcan con Entrega directa; los de delivery se asignan a un repartidor.",
    listos: "Listos para entregar",
    contador: (cantidad: number) =>
      cantidad === 1 ? "1 pedido listo" : `${cantidad} pedidos listos`,
    vacio: "No hay pedidos listos para entregar.",
    cargando: "Cargando pedidos listos",
    errorCarga: {
      titulo: "No pudimos cargar los pedidos listos",
      texto: "Revisa tu conexión e inténtalo de nuevo.",
    },
    tarjeta: {
      entrega: { delivery: "Delivery", recojo: "Recojo" },
      plato: "Plato",
      direccion: "Dirección",
      referencia: "Referencia",
      nota: "Nota",
      sinDato: "—",
      entregaDirecta: "Entrega directa",
      delivery: "Delivery",
    },
    ventana: {
      titulo: "Asignar repartidor",
      texto: (codigo: string) => `Pedido ${codigo} · elige quién lo llevará al cliente.`,
      repartidores: "Repartidores activos",
      sinRepartidores: "No hay repartidores activos.",
      cancelar: "Cancelar",
      asignar: "Asignar",
      cargando: "Cargando repartidores",
      error: "No pudimos cargar los repartidores.",
      sinDireccion: "Este pedido no tiene dirección de entrega: usa Entrega directa.",
    },
    avisos: {
      entregaDirecta: (codigo: string) => `Entrega directa · ${codigo}`,
      asignado: (codigo: string, repartidor: string) => `${codigo} asignado a ${repartidor}`,
      error: "No pudimos registrar la entrega. Revisa la lista e inténtalo de nuevo.",
    },
  },
  misEntregas: {
    titulo: "Mis entregas",
    unidad: "entregas",
    descripcion:
      "Los pedidos que te asignaron hoy. Llama al cliente si lo necesitas y marca cada uno al entregarlo.",
    indicadores: { porEntregar: "Por entregar", entregadosHoy: "Entregados hoy" },
    vacio: "No tienes entregas pendientes.",
    cargando: "Cargando tus entregas",
    errorCarga: {
      titulo: "No pudimos cargar tus entregas",
      texto: "Revisa tu conexión e inténtalo de nuevo.",
    },
    tarjeta: {
      pedido: (codigo: string) => `Pedido ${codigo}`,
      enCamino: "En camino",
      plato: "Plato",
      direccion: "Dirección",
      referencia: "Referencia",
      sinDato: "—",
      llamar: "Llamar",
      llamarA: (cliente: string) => `Llamar a ${cliente}`,
      marcarEntregado: "Marcar entregado",
    },
    confirmacion: {
      titulo: "¿Marcar como entregado?",
      texto: (codigo: string, cliente: string) =>
        `Confirma que entregaste el pedido ${codigo} a ${cliente}.`,
      confirmar: "Sí, entregado",
      cancelar: "Todavía no",
    },
    avisos: {
      entregado: (codigo: string) => `Entregado · ${codigo}`,
      error: "No pudimos marcar la entrega. Revisa la lista e inténtalo de nuevo.",
    },
  },
} as const;
