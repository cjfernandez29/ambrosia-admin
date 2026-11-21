import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";

export const cajon: Components<Theme>["MuiDrawer"] = {
  defaultProps: {
    anchor: "right",
  },
  styleOverrides: {
    paper: {
      backgroundColor: colores.superficie,
      borderLeft: `1px solid ${colores.borde}`,
    },
  },
};
