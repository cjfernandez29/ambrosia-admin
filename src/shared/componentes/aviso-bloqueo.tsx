import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Lock } from "lucide-react";
import { colores, radios } from "@/styles";
import { textosComponentes } from "./componentes.textos";
import { Icono } from "./icono";

export interface PropsAvisoBloqueo {
  titulo: string;
  texto: string;
}

export function AvisoBloqueo({ titulo, texto }: PropsAvisoBloqueo) {
  return (
    <Box
      role="note"
      sx={{
        display: "flex",
        gap: 1.5,
        alignItems: "flex-start",
        p: 2,
        borderRadius: `${radios.tarjeta}px`,
        border: `1.5px dashed ${colores.interruptorApagado}`,
        backgroundColor: colores.suave,
      }}
    >
      <Icono icono={Lock} tamano={22} color="textoSuave" />
      <Box>
        <Typography variant="destacado" component="p">
          {`${titulo} · ${textosComponentes.avisoBloqueo.prefijo}`}
        </Typography>
        <Typography variant="cuerpo" component="p" sx={{ color: colores.textoSuave }}>
          {texto}
        </Typography>
      </Box>
    </Box>
  );
}
