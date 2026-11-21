import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { radios } from "../tokens/radii";
import { sombras } from "../tokens/shadows";

export const tarjeta: Components<Theme>["MuiCard"] = {
  defaultProps: {
    elevation: 0,
  },
  styleOverrides: {
    root: {
      borderRadius: radios.tarjeta,
      border: `1px solid ${colores.borde}`,
      boxShadow: sombras.tarjeta,
      backgroundColor: colores.superficie,
    },
  },
};

export const papel: Components<Theme>["MuiPaper"] = {
  styleOverrides: {
    rounded: {
      borderRadius: radios.tarjeta,
    },
  },
};
