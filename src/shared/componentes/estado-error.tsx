import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { CircleAlert, RotateCcw } from "lucide-react";
import { colores } from "@/styles";
import { BotonSecundario } from "./boton-secundario";
import { textosComponentes } from "./componentes.textos";
import { Icono } from "./icono";

export interface PropsEstadoError {
  titulo?: string;
  texto?: string;
  alReintentar: () => void;
}

const textos = textosComponentes.estadoError;

export function EstadoError({
  titulo = textos.titulo,
  texto = textos.texto,
  alReintentar,
}: PropsEstadoError) {
  return (
    <Stack
      role="alert"
      spacing={1.5}
      sx={{ alignItems: "center", textAlign: "center", py: 5, px: 2 }}
    >
      <Box
        sx={{
          width: 64,
          height: 64,
          display: "grid",
          placeItems: "center",
          borderRadius: "50%",
          backgroundColor: colores.avisoFondo,
          border: `1px solid ${colores.avisoBorde}`,
        }}
      >
        <Icono icono={CircleAlert} tamano={28} color="iconoMiel" />
      </Box>
      <Typography variant="h2" component="h2" sx={{ pt: 0.5 }}>
        {titulo}
      </Typography>
      <Typography variant="cuerpo" sx={{ color: colores.textoSuave, maxWidth: 420 }}>
        {texto}
      </Typography>
      <Box sx={{ pt: 1 }}>
        <BotonSecundario icono={RotateCcw} onClick={alReintentar}>
          {textos.reintentar}
        </BotonSecundario>
      </Box>
    </Stack>
  );
}
