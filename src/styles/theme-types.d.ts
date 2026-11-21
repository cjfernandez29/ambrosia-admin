import type { CSSProperties } from "react";
import type { Espacios } from "./tokens/spacing";
import type { Radios } from "./tokens/radii";
import type { Sombras } from "./tokens/shadows";

interface ColoresAmbrosia {
  verdeBosque: string;
  naranja: string;
  miel: string;
  verdeHoja: string;
  verdeTexto: string;
  suave: string;
  activoSuave: string;
  avisoFondo: string;
  avisoBorde: string;
  bordeCampo: string;
  fondoAdmin: string;
  textoMedio: string;
}

interface VariantesAmbrosia {
  heroe: CSSProperties;
  nombrePlato: CSSProperties;
  cifra: CSSProperties;
  cuerpo: CSSProperties;
  destacado: CSSProperties;
  etiqueta: CSSProperties;
  tituloPagina: CSSProperties;
  cifraIndicador: CSSProperties;
  etiquetaAdmin: CSSProperties;
  encabezadoTabla: CSSProperties;
  textoTabla: CSSProperties;
}

declare module "@mui/material/styles" {
  interface Palette extends ColoresAmbrosia {}
  interface PaletteOptions extends Partial<ColoresAmbrosia> {}

  interface Theme {
    sombras: Sombras;
    radios: Radios;
    espacios: Espacios;
  }
  interface ThemeOptions {
    sombras?: Sombras;
    radios?: Radios;
    espacios?: Espacios;
  }

  interface TypographyVariants extends VariantesAmbrosia {}
  interface TypographyVariantsOptions extends Partial<VariantesAmbrosia> {}

  interface BreakpointOverrides {
    xs: false;
    sm: false;
    md: false;
    lg: false;
    xl: false;
    movil: true;
    tablet: true;
    escritorio: true;
    escritorioAmplio: true;
  }
}

declare module "@mui/material/Typography" {
  interface TypographyPropsVariantOverrides {
    heroe: true;
    nombrePlato: true;
    cifra: true;
    cuerpo: true;
    destacado: true;
    etiqueta: true;
    tituloPagina: true;
    cifraIndicador: true;
    etiquetaAdmin: true;
    encabezadoTabla: true;
    textoTabla: true;
  }
}
