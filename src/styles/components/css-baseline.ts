import type { Components, Theme } from "@mui/material/styles";
import { colores } from "../tokens/colors";
import { familias } from "../tokens/typography";

export const ATRIBUTO_NO_IMPRIMIR = "data-no-imprimir";

export const cssBase: Components<Theme>["MuiCssBaseline"] = {
  styleOverrides: {
    body: {
      backgroundColor: colores.fondo,
      color: colores.verdeBosque,
      fontFamily: familias.texto,
      WebkitFontSmoothing: "antialiased",
      MozOsxFontSmoothing: "grayscale",
    },
    ":focus-visible": {
      outline: `3px solid ${colores.verdeHoja}`,
      outlineOffset: 2,
    },
    "@media (prefers-reduced-motion: reduce)": {
      "*, *::before, *::after": {
        animationDuration: "0.01ms !important",
        animationIterationCount: "1 !important",
        transitionDuration: "0.01ms !important",
        scrollBehavior: "auto !important",
      },
    },
    "@media print": {
      [`[${ATRIBUTO_NO_IMPRIMIR}]`]: { display: "none !important" },
      body: { backgroundColor: colores.blanco },
      ".MuiCard-root, .MuiPaper-root": { boxShadow: "none !important" },
    },
  },
};
