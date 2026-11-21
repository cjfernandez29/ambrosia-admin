import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { radios } from "../tokens/radii";
import { sombras } from "../tokens/shadows";
import { espacios } from "../tokens/spacing";
import { variantesTipograficas } from "../tokens/typography";

export const boton: Components<Theme>["MuiButton"] = {
  defaultProps: {
    disableElevation: true,
  },
  styleOverrides: {
    root: {
      ...variantesTipograficas.boton,
      borderRadius: radios.boton,
      minHeight: espacios.areaTactil,
      gap: 8,
      transition: "transform .15s ease, box-shadow .15s ease, background-color .15s ease",
    },
    sizeLarge: {
      minHeight: espacios.alturas.botonAdmin,
      paddingInline: 24,
    },
    contained: {
      backgroundColor: colores.naranja,
      color: colores.verdeBosque,
      boxShadow: sombras.botonNaranja,
      "&:hover": {
        backgroundColor: colores.naranja,
        boxShadow: sombras.botonNaranjaHover,
        transform: "translateY(-1px)",
      },
      "&:active": { transform: "translateY(0)" },
      "&.Mui-disabled": {
        backgroundColor: colores.naranja,
        color: colores.verdeBosque,
        boxShadow: "none",
        opacity: 0.6,
      },
    },
    outlined: {
      backgroundColor: colores.superficie,
      color: colores.verdeBosque,
      border: `1.5px solid ${colores.verdeBosque}`,
      "&:hover": {
        backgroundColor: colores.suave,
        border: `1.5px solid ${colores.verdeBosque}`,
      },
      "&.Mui-disabled": {
        color: colores.verdeBosque,
        border: `1.5px solid ${colores.verdeBosque}`,
        opacity: 0.5,
      },
    },
    text: {
      color: colores.verdeTexto,
    },
  },
};
