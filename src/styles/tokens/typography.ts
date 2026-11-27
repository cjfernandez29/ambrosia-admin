import type { CSSProperties } from "react";
import { puntosQuiebre } from "./breakpoints";

export const familias = {
  titulos: "var(--fuente-outfit), system-ui, sans-serif",
  texto: "var(--fuente-nunito), system-ui, sans-serif",
} as const;

export const pesosTitulo = {
  normal: 600,
  fuerte: 800,
} as const;

type TamanosPorDispositivo = {
  escritorioAmplio?: number;
  escritorio: number;
  tablet: number;
  movil: number;
};

export type EstiloTipografico = CSSProperties & {
  [consultaMedia: `@media ${string}`]: CSSProperties;
};

const consultaTablet = `@media (min-width:${puntosQuiebre.tablet}px)` as const;
const consultaEscritorio = `@media (min-width:${puntosQuiebre.escritorio}px)` as const;
const consultaEscritorioAmplio = `@media (min-width:${puntosQuiebre.escritorioAmplio}px)` as const;

function tamanoResponsivo({
  escritorioAmplio,
  escritorio,
  tablet,
  movil,
}: TamanosPorDispositivo): EstiloTipografico {
  return {
    fontSize: movil,
    [consultaTablet]: { fontSize: tablet },
    [consultaEscritorio]: { fontSize: escritorio },
    [consultaEscritorioAmplio]: { fontSize: escritorioAmplio ?? escritorio },
  };
}

const cifras: CSSProperties = { fontVariantNumeric: "tabular-nums" };

export const variantesTipograficas = {
  heroe: {
    fontFamily: familias.titulos,
    fontWeight: 600,
    letterSpacing: "-0.02em",
    lineHeight: 1.1,
    ...tamanoResponsivo({ escritorio: 52, tablet: 44, movil: 34 }),
  },
  h1: {
    fontFamily: familias.titulos,
    fontWeight: 600,
    letterSpacing: "-0.025em",
    lineHeight: 1.1,
    ...tamanoResponsivo({ escritorio: 38, tablet: 34, movil: 28 }),
  },
  h2: {
    fontFamily: familias.titulos,
    fontWeight: 600,
    letterSpacing: "-0.02em",
    lineHeight: 1.1,
    ...tamanoResponsivo({ escritorio: 26, tablet: 26, movil: 24 }),
  },
  h3: {
    fontFamily: familias.titulos,
    fontWeight: 600,
    letterSpacing: "-0.01em",
    lineHeight: 1.1,
    fontSize: 18,
  },
  nombrePlato: {
    fontFamily: familias.titulos,
    fontWeight: 600,
    letterSpacing: "-0.02em",
    lineHeight: 1.1,
    ...tamanoResponsivo({ escritorio: 22, tablet: 22, movil: 21 }),
  },
  cifra: {
    fontFamily: familias.titulos,
    fontWeight: 600,
    letterSpacing: "-0.02em",
    lineHeight: 1.1,
    ...cifras,
    ...tamanoResponsivo({ escritorio: 38, tablet: 36, movil: 30 }),
  },
  cuerpo: {
    fontFamily: familias.texto,
    fontWeight: 400,
    lineHeight: 1.5,
    ...tamanoResponsivo({ escritorio: 16, tablet: 16, movil: 15 }),
  },
  destacado: {
    fontFamily: familias.texto,
    fontWeight: 800,
    lineHeight: 1.5,
    ...tamanoResponsivo({ escritorio: 16, tablet: 16, movil: 15 }),
  },
  tituloPagina: {
    fontFamily: familias.titulos,
    fontWeight: 800,
    letterSpacing: "-0.02em",
    lineHeight: 1.15,
    ...tamanoResponsivo({ escritorioAmplio: 24, escritorio: 22, tablet: 22, movil: 19 }),
  },
  cifraIndicador: {
    fontFamily: familias.titulos,
    fontWeight: 800,
    letterSpacing: "-0.02em",
    lineHeight: 1.05,
    ...cifras,
    ...tamanoResponsivo({ escritorioAmplio: 44, escritorio: 40, tablet: 36, movil: 28 }),
  },
  etiquetaAdmin: {
    fontFamily: familias.texto,
    fontWeight: 800,
    fontSize: 12,
    letterSpacing: "0.06em",
    lineHeight: 1.3,
    textTransform: "uppercase",
  },
  encabezadoTabla: {
    fontFamily: familias.texto,
    fontWeight: 800,
    fontSize: 12,
    letterSpacing: "0.04em",
    lineHeight: 1.3,
    textTransform: "uppercase",
  },
  textoTabla: {
    fontFamily: familias.texto,
    fontWeight: 600,
    fontSize: 14,
    lineHeight: 1.4,
    ...cifras,
  },
  boton: {
    fontFamily: familias.texto,
    fontWeight: 700,
    fontSize: 16,
    textTransform: "none",
  },
  chip: {
    fontFamily: familias.texto,
    fontWeight: 700,
    fontSize: 14,
  },
  etiqueta: {
    fontFamily: familias.texto,
    fontWeight: 700,
    fontSize: 13,
    lineHeight: 1.45,
    textTransform: "none",
  },
} satisfies Record<string, EstiloTipografico>;

export type VarianteTipografica = keyof typeof variantesTipograficas;
