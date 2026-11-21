import { textosComunes } from "../textos/comunes.textos";

export const textosComponentes = {
  logo: {
    alternativo: textosComunes.nombreApp,
  },
  platoKcal: {
    unidad: "kcal",
  },
  ventana: {
    cerrar: "Cerrar",
  },
  cargando: {
    etiqueta: "Cargando",
  },
  estadoError: {
    titulo: textosComunes.error.titulo,
    texto: textosComunes.error.texto,
    reintentar: textosComunes.error.reintentar,
  },
  paginacion: {
    etiqueta: "Paginación",
    anterior: "Anterior",
    siguiente: "Siguiente",
    paginaAnterior: "Página anterior",
    paginaSiguiente: "Página siguiente",
    pagina: (numero: number) => `Página ${numero}`,
    salto: "…",
    resumen: (desde: number, hasta: number, total: number, unidad: string) =>
      `Mostrando ${desde}–${hasta} de ${total} ${unidad}`,
  },
  buscador: {
    limpiar: "Limpiar búsqueda",
  },
  filtros: {
    conCantidad: (etiqueta: string, cantidad: number) => `${etiqueta} (${cantidad})`,
  },
  interruptor: {
    activar: (nombre: string) => `Activar ${nombre}`,
    desactivar: (nombre: string) => `Desactivar ${nombre}`,
  },
  etiquetaAlergia: {
    prefijo: "ALERGIA:",
  },
  insignia: {
    etiqueta: (cantidad: number, texto: string) => `${cantidad} ${texto}`,
  },
  avisoBloqueo: {
    prefijo: "Bloqueado",
  },
  pantallaPendiente: {
    titulo: "Disponible pronto",
    texto: "Estamos preparando esta sección. Muy pronto podrás usarla.",
  },
} as const;
