import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { radios } from "../tokens/radii";
import { espacios } from "../tokens/spacing";
import { familias } from "../tokens/typography";

export const acordeon: Components<Theme>["MuiAccordion"] = {
  defaultProps: { disableGutters: true, elevation: 0 },
  styleOverrides: {
    root: {
      backgroundColor: colores.superficie,
      border: `1px solid ${colores.borde}`,
      borderRadius: `${radios.campo}px`,
      "&::before": { display: "none" },
      "&:first-of-type, &:last-of-type": { borderRadius: `${radios.campo}px` },
      "&.Mui-expanded": { borderColor: colores.bordeCampo },
    },
  },
};

export const resumenAcordeon: Components<Theme>["MuiAccordionSummary"] = {
  styleOverrides: {
    root: {
      minHeight: espacios.areaTactil + 12,
      paddingInline: 18,
      borderRadius: `${radios.campo}px`,
      "&.Mui-focusVisible": { backgroundColor: colores.activoSuave },
    },
    content: {
      fontFamily: familias.titulos,
      fontWeight: 600,
      fontSize: 17,
      color: colores.verdeBosque,
      marginBlock: 14,
    },
    expandIconWrapper: { color: colores.verdeTexto },
  },
};

export const detalleAcordeon: Components<Theme>["MuiAccordionDetails"] = {
  styleOverrides: {
    root: { paddingInline: 18, paddingBottom: 18, paddingTop: 0, color: colores.verdeBosque },
  },
};
