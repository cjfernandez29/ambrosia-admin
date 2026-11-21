import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";

export const radio: Components<Theme>["MuiRadio"] = {
  styleOverrides: {
    root: {
      color: colores.bordeCampo,
      "&.Mui-checked": { color: colores.naranja },
    },
  },
};
