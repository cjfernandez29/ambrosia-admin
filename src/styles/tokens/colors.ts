export const colores = {
  verdeBosque: "#183d0a",
  naranja: "#ec9601",
  naranjaOscuro: "#d48700",
  miel: "#ffb207",
  verdeHoja: "#75a201",
  verdeTexto: "#4c6f00",
  fondo: "#F6F9F1",
  superficie: "#FFFFFF",
  textoSuave: "#55684a",
  borde: "#E3EAD8",
  bordeCampo: "#D5DFC8",
  suave: "#F1F6E8",
  activoSuave: "#EAF2DC",
  avisoFondo: "#FFF6E1",
  avisoBorde: "#FBE1A6",
  blanco: "#FFFFFF",

  textoSobreVerde: "#CFE0B8",

  fondoAdmin: "#EEF2E6",
  textoMedio: "#3c5230",
  interruptorApagado: "#A9BE93",
  fondoAlerta: "#FFEFC9",
  textoAlerta: "#8a4b00",
  fondoIconoMiel: "rgba(255,178,7,.22)",

  platoCentro: "#2b5e17",
  platoBorde: "#22520f",
  platoAnillo: "#1d480c",

  pasoPendiente: "#C9D4BC",
  textoPendiente: "#7C8E70",
  barraCalorias: "#E6EDDC",

  fondoMiel: "#FFE7B3",
  iconoMiel: "#b86e00",
  fondoHoja: "#D6E6B0",
  iconoHoja: "#3f5e00",
  fondoVerdeClaro: "#E2ECC9",
  fondoPrecio: "#FFF0CC",
  fondoPastilla: "#E6EFD3",
  fondoAlergia: "#FFF0D6",
  fondoIngreso: "#EAF1DD",
  fondoAvisoControl: "#FFF5E0",

  googleBorde: "#747775",
  googleTexto: "#1F1F1F",
  googleAzul: "#4285F4",
  googleVerde: "#34A853",
  googleAmarillo: "#FBBC05",
  googleRojo: "#EA4335",
} as const;

export const tintesPlatos = {
  secoDePollo: "#FBE7C2",
  pescadoALaPlancha: "#E2ECC9",
  lomoSaltado: "#FFEDBD",
  ensaladaCesar: "#E6F0D0",
} as const;

export const coloresTransparentes = {
  capa: "rgba(24,61,10,.45)",
  haloCampo: "rgba(117,162,1,.18)",
  mielResaltado: "rgba(255,178,7,.6)",
  anilloMiel: "rgba(255,178,7,.65)",
  haloNaranja: "rgba(236,150,1,.22)",
} as const;

export const coloresEtapaPedido = {
  pago_por_confirmar: { fondo: "#FFEFC9", texto: "#8a4b00" },
  pago_rechazado: { fondo: "#F2D7D2", texto: "#8c3b2b" },
  por_preparar: { fondo: "#E7EFDC", texto: "#3c5230" },
  en_cocina: { fondo: "#FBD9A8", texto: "#8a5200" },
  listo_para_entregar: { fondo: "#CDE3A4", texto: "#36560a" },
  en_camino: { fondo: "#4c6f00", texto: "#FFFFFF" },
  entregado: { fondo: "#183d0a", texto: "#FFFFFF" },
} as const;

export const coloresBloqueEtapa = {
  pago_por_confirmar: { fondo: "#FFF3DA", texto: "#8a4b00" },
  pago_rechazado: { fondo: "#F2D7D2", texto: "#8c3b2b" },
  por_preparar: { fondo: "#EFF5E4", texto: "#3c5230" },
  en_cocina: { fondo: "#FDEAD0", texto: "#8a5200" },
  listo_para_entregar: { fondo: "#E3EFCB", texto: "#36560a" },
  en_camino: { fondo: "#D3E5AE", texto: "#2c4a12" },
  entregado: { fondo: "#183d0a", texto: "#FFFFFF" },
} as const;

export type TonoEtapa = keyof typeof coloresEtapaPedido;

export type Colores = typeof colores;
