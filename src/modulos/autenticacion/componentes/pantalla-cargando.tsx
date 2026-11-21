import Box from "@mui/material/Box";
import { Cargando } from "@/shared/componentes";
import { colores } from "@/styles";
import { textosAutenticacion } from "./autenticacion.textos";

export function PantallaCargando({ completa = true }: { completa?: boolean }) {
  return (
    <Box
      role="status"
      sx={{
        minHeight: completa ? "100dvh" : "50dvh",
        display: "grid",
        placeItems: "center",
        backgroundColor: completa ? colores.fondoAdmin : "transparent",
      }}
    >
      <Cargando etiqueta={textosAutenticacion.guardas.verificando} />
    </Box>
  );
}
