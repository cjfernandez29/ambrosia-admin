import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { espacios } from "../tokens/spacing";
import { familias } from "../tokens/typography";

export const navegacionInferior: Components<Theme>["MuiBottomNavigation"] = {
  defaultProps: {
    showLabels: true,
  },
  styleOverrides: {
    root: {
      height: espacios.alturas.barraInferior,
      backgroundColor: colores.superficie,
      borderTop: `1px solid ${colores.borde}`,
    },
  },
};

export const accionNavegacionInferior: Components<Theme>["MuiBottomNavigationAction"] = {
  styleOverrides: {
    root: {
      color: colores.textoSuave,
      minWidth: espacios.areaTactil,
      gap: 4,
      "&.Mui-selected": { color: colores.verdeBosque },
    },
    label: {
      fontFamily: familias.texto,
      fontWeight: 700,
      fontSize: 12,
      "&.Mui-selected": { fontSize: 12, fontWeight: 800 },
    },
  },
};
