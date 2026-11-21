import type { Components, Theme } from "@mui/material/styles";
import { colores, coloresTransparentes } from "../tokens/colors";
import { radios } from "../tokens/radii";
import { sombras } from "../tokens/shadows";

export const ventana: Components<Theme>["MuiDialog"] = {
  styleOverrides: {
    paper: {
      borderRadius: radios.ventana,
      boxShadow: sombras.ventana,
      backgroundColor: colores.fondo,
    },
    paperFullScreen: {
      borderRadius: 0,
    },
  },
};

export const capa: Components<Theme>["MuiBackdrop"] = {
  styleOverrides: {
    root: {
      "&:not(.MuiBackdrop-invisible)": { backgroundColor: coloresTransparentes.capa },
    },
  },
};
