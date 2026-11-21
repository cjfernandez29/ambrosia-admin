import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";

export const casilla: Components<Theme>["MuiCheckbox"] = {
  styleOverrides: {
    root: {
      color: colores.bordeCampo,
      "&.Mui-checked": { color: colores.naranja },
      "&.Mui-focusVisible": {
        outline: `3px solid ${colores.verdeHoja}`,
        outlineOffset: 2,
      },
    },
  },
};
