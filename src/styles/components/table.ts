import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { variantesTipograficas } from "../tokens/typography";

export const celdaTabla: Components<Theme>["MuiTableCell"] = {
  styleOverrides: {
    root: {
      ...variantesTipograficas.textoTabla,
      color: colores.verdeBosque,
      borderBottom: `1px solid ${colores.borde}`,
      paddingBlock: 12,
      paddingInline: 14,
    },
    head: {
      ...variantesTipograficas.encabezadoTabla,
      color: colores.textoSuave,
      backgroundColor: colores.suave,
      whiteSpace: "nowrap",
    },
  },
};

export const filaTabla: Components<Theme>["MuiTableRow"] = {
  styleOverrides: {
    root: {
      "&:last-of-type td": { borderBottom: "none" },
      "&.MuiTableRow-hover:hover": { backgroundColor: colores.suave },
    },
  },
};
