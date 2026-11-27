export const textosPagos = {
  titulo: "Pagos por confirmar",
  descripcion:
    "Todos los pagos se revisan a mano: Yape, Plin o transferencia a cuenta. Mira que el monto y el número de operación coincidan con lo que llegó. Recién al confirmar, el pedido pasa a cocina.",
  pendientes: {
    titulo: "Pagos pendientes",
    contador: (cantidad: number) =>
      cantidad === 1 ? "1 pago por confirmar" : `${cantidad} pagos por confirmar`,
    vacio: "No hay pagos por confirmar.",
    cargando: "Cargando pagos por confirmar",
    unidad: "pagos",
    errorCarga: {
      titulo: "No pudimos cargar los pagos",
      texto: "Revisa tu conexión e inténtalo de nuevo.",
    },
  },
  tarjeta: {
    capturaEtiqueta: "CAPTURA PAGO",
    sinCaptura: "Sin captura",
    verCaptura: "Ver captura",
    altCaptura: (codigo: string) => `Captura del pago del pedido ${codigo}`,
    plato: "Plato",
    metodo: "Método de pago",
    monto: "Monto",
    pedido: "Nº de pedido",
    confirmar: "Confirmar pago",
    rechazar: "Rechazar",
  },
  metodos: { yape: "Yape", plin: "Plin", transferencia: "Transferencia" },
  captura: {
    titulo: (codigo: string) => `Captura · ${codigo}`,
    cerrar: "Cerrar captura",
    cargando: "Cargando la captura",
    error: "No pudimos cargar la captura.",
  },
  rechazo: {
    titulo: "¿Rechazar este pago?",
    texto: (codigo: string) =>
      `El pedido ${codigo} se queda sin confirmar y se avisa al cliente para que reenvíe la captura.`,
    motivo: "Motivo (opcional, máximo 200 caracteres)",
    confirmar: "Sí, rechazar",
    cancelar: "Cancelar",
  },
  avisos: {
    confirmado: (codigo: string) => `Pago confirmado · ${codigo} enviado a cocina`,
    rechazado: "Pago rechazado · se avisa al cliente",
    error: "No pudimos resolver el pago. Revisa la lista e inténtalo de nuevo.",
  },
  confirmados: {
    titulo: "Pagos confirmados",
    dia: "Día",
    vacio: "No hay pagos confirmados este día.",
    unidad: "pagos",
    cargando: "Cargando pagos confirmados",
    errorCarga: "No pudimos cargar los pagos confirmados.",
    columnas: { pedido: "Código pedido", cliente: "Cliente", pago: "Pago", total: "Total" },
  },
} as const;
