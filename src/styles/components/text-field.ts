import type { Components, Theme } from "@mui/material/styles";
import { colores, coloresTransparentes } from "../tokens/colors";
import { radios } from "../tokens/radii";
import { espacios } from "../tokens/spacing";
import { familias } from "../tokens/typography";

export const campoTexto: Components<Theme>["MuiTextField"] = {
  defaultProps: {
    variant: "outlined",
    fullWidth: true,
  },
};

export const campoContorno: Components<Theme>["MuiOutlinedInput"] = {
  styleOverrides: {
    root: {
      fontFamily: familias.texto,
      fontSize: 16,
      borderRadius: radios.campo,
      backgroundColor: colores.superficie,
      minHeight: espacios.alturas.campoAdmin,
      "& .MuiOutlinedInput-notchedOutline": { borderColor: colores.bordeCampo },
      "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: colores.verdeHoja },
      "&.Mui-focused": { boxShadow: `0 0 0 4px ${coloresTransparentes.haloCampo}` },
      "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
        borderColor: colores.verdeHoja,
        borderWidth: 1.5,
      },
    },
  },
};

export const etiquetaCampo: Components<Theme>["MuiInputLabel"] = {
  styleOverrides: {
    root: {
      fontFamily: familias.texto,
      color: colores.textoSuave,
      "&.Mui-focused": { color: colores.verdeTexto },
    },
  },
};
