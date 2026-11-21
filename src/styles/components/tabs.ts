import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { espacios } from "../tokens/spacing";
import { familias } from "../tokens/typography";

export const pestanas: Components<Theme>["MuiTabs"] = {
  styleOverrides: {
    root: { minHeight: espacios.areaTactil },
    indicator: { backgroundColor: colores.naranja, height: 3, borderRadius: 3 },
  },
};

export const pestana: Components<Theme>["MuiTab"] = {
  styleOverrides: {
    root: {
      fontFamily: familias.texto,
      fontWeight: 700,
      fontSize: 14,
      textTransform: "none",
      minHeight: espacios.areaTactil,
      color: colores.textoSuave,
      "&.Mui-selected": { color: colores.verdeBosque, fontWeight: 800 },
    },
  },
};
