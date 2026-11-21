import type { Components, Theme } from "@mui/material/styles";
import { colores, coloresTransparentes } from "../tokens/colors";

export const interruptor: Components<Theme>["MuiSwitch"] = {
  styleOverrides: {
    root: {
      width: 46,
      height: 28,
      padding: 0,
      overflow: "visible",
    },
    switchBase: {
      padding: 4,
      "&.Mui-checked": {
        transform: "translateX(18px)",
        color: colores.blanco,
      },
      "&.Mui-checked + .MuiSwitch-track": {
        backgroundColor: colores.verdeHoja,
        opacity: 1,
      },
      "&.Mui-focusVisible + .MuiSwitch-track": {
        boxShadow: `0 0 0 4px ${coloresTransparentes.haloCampo}`,
        outline: `3px solid ${colores.verdeHoja}`,
        outlineOffset: 2,
      },
    },
    thumb: {
      width: 20,
      height: 20,
      boxShadow: "none",
      color: colores.blanco,
    },
    track: {
      borderRadius: 14,
      backgroundColor: colores.interruptorApagado,
      opacity: 1,
    },
  },
};
