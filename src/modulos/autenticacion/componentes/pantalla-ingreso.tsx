import Box from "@mui/material/Box";
import { ID_CONTENIDO, LogoAmbrosia } from "@/shared/componentes";
import { colores } from "@/styles";
import { FormularioIngreso } from "./formulario-ingreso";
import { PanelBienvenida } from "./panel-bienvenida";

export function PantallaIngreso() {
  return (
    <Box
      component="main"
      id={ID_CONTENIDO}
      sx={{
        minHeight: "100dvh",
        display: "grid",
        gridTemplateColumns: { movil: "1fr", tablet: "1fr 1fr" },
        backgroundColor: colores.superficie,
      }}
    >
      <PanelBienvenida />
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: { movil: "flex-start", tablet: "center" },
          gap: 3,
          px: { movil: "20px", tablet: "40px", escritorio: "64px" },
          py: { movil: "32px", tablet: "40px", escritorio: "56px" },
        }}
      >
        <Box sx={{ display: { movil: "block", tablet: "none" }, alignSelf: "flex-start" }}>
          <LogoAmbrosia ancho={128} prioridad />
        </Box>
        <FormularioIngreso />
      </Box>
    </Box>
  );
}
