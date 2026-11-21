import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { sombras } from "../tokens/shadows";
import { familias } from "../tokens/typography";

export const pista: Components<Theme>["MuiTooltip"] = {
  defaultProps: {
    arrow: false,
    enterTouchDelay: 0,
  },
  styleOverrides: {
    tooltip: {
      backgroundColor: colores.superficie,
      color: colores.verdeBosque,
      border: `1.5px solid ${colores.verdeBosque}`,
      borderRadius: 12,
      padding: "8px 10px",
      fontFamily: familias.texto,
      fontSize: 12,
      fontWeight: 600,
      lineHeight: 1.4,
      maxWidth: 280,
      boxShadow: sombras.pista,
    },
  },
};
