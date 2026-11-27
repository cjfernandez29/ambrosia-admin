import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { ContenedorPantalla } from "./contenedor-pantalla";
import { textosComponentes } from "./componentes.textos";
import { EsqueletoTabla } from "./esqueleto-tabla";

export function EsqueletoPantalla() {
  return (
    <ContenedorPantalla>
      <Box
        role="status"
        aria-label={textosComponentes.cargando.etiqueta}
        aria-busy
        sx={{ display: "grid", gap: 2 }}
      >
        <Skeleton variant="text" width="40%" height={40} />
        <Skeleton variant="text" width="70%" height={22} />
        <EsqueletoTabla />
      </Box>
    </ContenedorPantalla>
  );
}
