import Box from "@mui/material/Box";
import type { ReactNode } from "react";
import { espacios } from "@/styles";

export const ID_CONTENIDO = "contenido";

export interface PropsContenedorPantalla {
  ancho?: keyof typeof espacios.anchoMaximo;
  children: ReactNode;
}

const { margenPantalla } = espacios;

export function ContenedorPantalla({ ancho = "admin", children }: PropsContenedorPantalla) {
  return (
    <Box
      component="main"
      id={ID_CONTENIDO}
      tabIndex={-1}
      sx={{
        width: "100%",
        minWidth: 0,
        "&:focus": { outline: "none" },
        px: {
          movil: `${margenPantalla.movil.horizontal}px`,
          tablet: `${margenPantalla.tablet.horizontal}px`,
          escritorio: `${margenPantalla.escritorio.horizontal}px`,
          escritorioAmplio: `${margenPantalla.escritorioAmplio.horizontal}px`,
        },
        py: {
          movil: `${margenPantalla.movil.vertical}px`,
          tablet: `${margenPantalla.tablet.vertical}px`,
          escritorio: `${margenPantalla.escritorio.vertical}px`,
          escritorioAmplio: `${margenPantalla.escritorioAmplio.vertical}px`,
        },
      }}
    >
      <Box sx={{ maxWidth: espacios.anchoMaximo[ancho], mx: "auto" }}>{children}</Box>
    </Box>
  );
}
