import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { familias } from "../tokens/typography";

export const TAMANO_ICONO_PASO = 28;

export const iconoPaso: Components<Theme>["MuiStepIcon"] = {
  styleOverrides: {
    root: {
      color: colores.pasoPendiente,
      "&.Mui-completed": { color: colores.verdeHoja },
      "&.Mui-active": { color: colores.naranja },
    },
  },
};

export const etiquetaPaso: Components<Theme>["MuiStepLabel"] = {
  styleOverrides: {
    label: {
      fontFamily: familias.texto,
      fontWeight: 400,
      fontSize: 16,
      color: colores.textoPendiente,
      "&.Mui-active, &.Mui-completed": { color: colores.verdeBosque, fontWeight: 800 },
    },
    iconContainer: { paddingRight: 14 },
  },
};

export const conectorPaso: Components<Theme>["MuiStepConnector"] = {
  styleOverrides: {
    root: {
      "&.MuiStepConnector-vertical": { marginLeft: TAMANO_ICONO_PASO / 2 - 1, padding: 0 },
      "&.Mui-active .MuiStepConnector-line, &.Mui-completed .MuiStepConnector-line": {
        borderColor: colores.verdeHoja,
      },
    },
    line: { borderColor: colores.pasoPendiente, borderLeftWidth: 2, minHeight: 22 },
  },
};
