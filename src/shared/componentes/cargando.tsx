import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { textosComponentes } from "./componentes.textos";

export interface PropsCargando {
  etiqueta?: string;
}

export function Cargando({ etiqueta = textosComponentes.cargando.etiqueta }: PropsCargando) {
  return (
    <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
      <CircularProgress color="secondary" aria-label={etiqueta} />
    </Box>
  );
}
