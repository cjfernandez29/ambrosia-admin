import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { familias } from "../tokens/typography";

export const avatar: Components<Theme>["MuiAvatar"] = {
  styleOverrides: {
    root: {
      backgroundColor: colores.fondoMiel,
      color: colores.verdeBosque,
      fontFamily: familias.titulos,
      fontWeight: 600,
      boxShadow: `0 0 0 2px ${colores.miel}`,
    },
  },
};
