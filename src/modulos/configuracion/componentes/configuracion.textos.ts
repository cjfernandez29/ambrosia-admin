export const textosConfiguracion = {
  titulo: "Configuración",
  descripcion:
    "Define cuándo se puede pedir, los tiempos y franjas de entrega, las zonas de delivery y los métodos de pago que ve la app del cliente.",
  guardar: "Guardar cambios",
  guardado: "Configuración guardada",
  errorGuardar: "No pudimos guardar los cambios. Inténtalo de nuevo.",
  errorCarga: {
    titulo: "No pudimos cargar la configuración",
    texto: "Revisa tu conexión e inténtalo de nuevo.",
  },
  cargando: "Cargando configuración",
  pedidos: {
    titulo: "Pedidos",
    texto: "Horario en que la app del cliente acepta pedidos y tiempo de entrega inmediata.",
    horaInicio: "Hora de inicio para pedir",
    horaFin: "Hora de fin para pedir",
    entregaInmediata: "Tiempo de entrega inmediata",
    opciones: {
      "25-35": "25 – 35 min",
      "35-45": "35 – 45 min",
      "45-60": "45 – 60 min",
    },
    avisoGuardado: "Horario de pedidos guardado",
  },
  franjas: {
    titulo: "Franjas horarias",
    texto: "Las franjas activas se ofrecen al cliente para elegir la hora de entrega.",
    avisoGuardado: "Franjas guardadas",
    activa: "Activa",
    inactiva: "Inactiva",
  },
  zonas: {
    titulo: "Zonas de delivery",
    texto: "Costo de envío por zona. Montos de ejemplo.",
    zona: "Zona",
    costo: "Costo (S/)",
    costoDe: (zona: string) => `Costo de ${zona}`,
    avisoGuardado: "Zonas de delivery guardadas",
    costoInvalido: "Escribe un costo válido.",
  },
  puntosRecojo: {
    titulo: "Puntos de recojo",
    texto: "Lugares donde el cliente puede recoger su pedido.",
    activo: "Activo",
    proximamente: "Próximamente",
  },
  datosDemo: {
    titulo: "Datos de demostración",
    texto:
      "Solo con datos simulados: vuelve los pedidos, platos, usuarios y la configuración a como estaban al empezar. Tu sesión sigue abierta.",
    boton: "Reiniciar datos",
    confirmacion: {
      titulo: "¿Reiniciar los datos de demostración?",
      texto: "Se pierden los cambios hechos en esta demostración.",
      confirmar: "Sí, reiniciar",
      cancelar: "Cancelar",
    },
    aviso: "Datos de demostración reiniciados",
    error: "No pudimos reiniciar los datos.",
  },
  metodosPago: {
    titulo: "Métodos de pago",
    texto: "Sin efectivo y sin pasarela: todos los pagos los confirma el administrador a mano.",
    avisoGuardado: "Métodos de pago guardados",
  },
} as const;
