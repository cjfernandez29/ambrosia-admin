import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { radios } from "../tokens/radii";
import { familias } from "../tokens/typography";

export const aviso: Components<Theme>["MuiSnackbar"] = {
  defaultProps: {
    anchorOrigin: { vertical: "bottom", horizontal: "center" },
    autoHideDuration: 2400,
  },
};

export const contenidoAviso: Components<Theme>["MuiSnackbarContent"] = {
  styleOverrides: {
    root: {
      backgroundColor: colores.verdeBosque,
      color: colores.blanco,
      borderRadius: radios.boton,
      fontFamily: familias.texto,
      fontWeight: 700,
    },
  },
};
