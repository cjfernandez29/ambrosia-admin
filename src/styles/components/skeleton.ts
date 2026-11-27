import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { radios } from "../tokens/radii";

export const esqueleto: Components<Theme>["MuiSkeleton"] = {
  defaultProps: {
    animation: "wave",
  },
  styleOverrides: {
    root: {
      backgroundColor: colores.activoSuave,
    },
    rounded: {
      borderRadius: radios.campo,
    },
    text: {
      borderRadius: radios.cuadroIcono,
    },
  },
};
