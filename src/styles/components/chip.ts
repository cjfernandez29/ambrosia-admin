import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { radios } from "../tokens/radii";
import { espacios } from "../tokens/spacing";
import { variantesTipograficas } from "../tokens/typography";

export const chip: Components<Theme>["MuiChip"] = {
  styleOverrides: {
    root: {
      ...variantesTipograficas.chip,
      borderRadius: radios.chip,
      minHeight: espacios.areaTactil,
      paddingInline: 6,
    },
    outlined: {
      backgroundColor: colores.superficie,
      borderColor: colores.bordeCampo,
      color: colores.verdeBosque,
      "&.MuiChip-clickable:hover": { backgroundColor: colores.suave },
    },
    filled: {
      backgroundColor: colores.verdeBosque,
      color: colores.blanco,
      "& .MuiChip-icon": { color: colores.miel },
      "&.MuiChip-clickable:hover": { backgroundColor: colores.verdeBosque },
    },
  },
};
