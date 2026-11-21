import { createTheme, type Theme } from "@mui/material/styles";
import { componentesTema } from "./components";
import { puntosQuiebre } from "./tokens/breakpoints";
import { colores } from "./tokens/colors";
import { radios } from "./tokens/radii";
import { sombras } from "./tokens/shadows";
import { espacios } from "./tokens/spacing";
import { familias, variantesTipograficas } from "./tokens/typography";

export function crearTema(): Theme {
  return createTheme({
    cssVariables: true,
    breakpoints: { values: puntosQuiebre },
    palette: {
      mode: "light",
      primary: {
        main: colores.naranja,
        dark: colores.naranjaOscuro,
        contrastText: colores.verdeBosque,
      },
      secondary: {
        main: colores.verdeBosque,
        contrastText: colores.blanco,
      },
      success: {
        main: colores.verdeHoja,
        contrastText: colores.blanco,
      },
      warning: {
        main: colores.miel,
        contrastText: colores.verdeBosque,
      },
      background: {
        default: colores.fondoAdmin,
        paper: colores.superficie,
      },
      text: {
        primary: colores.verdeBosque,
        secondary: colores.textoSuave,
      },
      divider: colores.borde,
      verdeBosque: colores.verdeBosque,
      naranja: colores.naranja,
      miel: colores.miel,
      verdeHoja: colores.verdeHoja,
      verdeTexto: colores.verdeTexto,
      suave: colores.suave,
      activoSuave: colores.activoSuave,
      avisoFondo: colores.avisoFondo,
      avisoBorde: colores.avisoBorde,
      bordeCampo: colores.bordeCampo,
      fondoAdmin: colores.fondoAdmin,
      textoMedio: colores.textoMedio,
    },
    typography: {
      fontFamily: familias.texto,
      button: variantesTipograficas.boton,
      h1: variantesTipograficas.h1,
      h2: variantesTipograficas.h2,
      h3: variantesTipograficas.h3,
      body1: variantesTipograficas.cuerpo,
      heroe: variantesTipograficas.heroe,
      nombrePlato: variantesTipograficas.nombrePlato,
      cifra: variantesTipograficas.cifra,
      cuerpo: variantesTipograficas.cuerpo,
      destacado: variantesTipograficas.destacado,
      etiqueta: variantesTipograficas.etiqueta,
      tituloPagina: variantesTipograficas.tituloPagina,
      cifraIndicador: variantesTipograficas.cifraIndicador,
      etiquetaAdmin: variantesTipograficas.etiquetaAdmin,
      encabezadoTabla: variantesTipograficas.encabezadoTabla,
      textoTabla: variantesTipograficas.textoTabla,
    },
    shape: { borderRadius: radios.campo },
    components: componentesTema,
    sombras,
    radios,
    espacios,
  });
}
