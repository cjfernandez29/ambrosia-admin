import { coloresTransparentes } from "./colors";

export const sombras = {
  tarjeta: "0 1px 2px rgba(24,61,10,.05), 0 8px 24px -8px rgba(24,61,10,.10)",
  tarjetaVerde: "0 20px 40px -20px rgba(24,61,10,.6)",
  botonNaranja: "0 6px 16px -4px rgba(236,150,1,.55)",
  botonNaranjaHover: "0 10px 20px -4px rgba(236,150,1,.6)",
  ventana: "0 40px 80px -30px rgba(24,61,10,.6)",
  capa: coloresTransparentes.capa,
  pista: "0 10px 26px -12px rgba(24,61,10,.55)",
  indicadorDestacado: "0 16px 32px -18px rgba(24,61,10,.9)",
  menuDesplegable: "0 22px 34px -20px rgba(24,61,10,.5)",
} as const;

export type Sombras = typeof sombras;
