import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { radios } from "../tokens/radii";
import { sombras } from "../tokens/shadows";
import { espacios } from "../tokens/spacing";
import { familias } from "../tokens/typography";

export const menu: Components<Theme>["MuiMenu"] = {
  styleOverrides: {
    paper: {
      marginTop: 6,
      minWidth: 220,
      padding: 6,
      borderRadius: radios.tarjetaHistorial,
      border: `1px solid ${colores.borde}`,
      boxShadow: sombras.menuDesplegable,
      backgroundColor: colores.superficie,
    },
    list: {
      padding: 0,
    },
  },
};

export const itemMenu: Components<Theme>["MuiMenuItem"] = {
  styleOverrides: {
    root: {
      minHeight: espacios.alturas.itemMenuAdmin,
      gap: 10,
      paddingInline: 12,
      borderRadius: radios.itemMenu,
      color: colores.verdeBosque,
      fontFamily: familias.texto,
      fontSize: 14,
      fontWeight: 700,
      "&:hover": { backgroundColor: colores.suave },
      "&.Mui-focusVisible": { backgroundColor: colores.activoSuave },
    },
  },
};
