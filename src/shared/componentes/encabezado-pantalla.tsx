import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { colores } from "@/styles";

export interface PropsEncabezadoPantalla {
  titulo: string;
  antetitulo?: string;
  etiqueta?: string;
  accion?: ReactNode;
}

export function EncabezadoPantalla({
  titulo,
  antetitulo,
  etiqueta,
  accion,
}: PropsEncabezadoPantalla) {
  return (
    <Box
      component="header"
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "flex-end",
        justifyContent: "space-between",
        columnGap: 2,
        rowGap: 1.5,
        mb: { movil: 2.5, tablet: 3.5 },
      }}
    >
      <Box sx={{ flex: "1 1 280px", minWidth: 0 }}>
        {antetitulo ? (
          <Typography variant="etiqueta" component="p" sx={{ color: colores.textoSuave, mb: 0.5 }}>
            {antetitulo}
          </Typography>
        ) : null}
        <Typography variant="h1" component="h1">
          {titulo}
        </Typography>
        {etiqueta ? (
          <Typography variant="cuerpo" sx={{ color: colores.textoSuave, mt: 0.75 }}>
            {etiqueta}
          </Typography>
        ) : null}
      </Box>
      {accion ? <Box sx={{ flexShrink: 0 }}>{accion}</Box> : null}
    </Box>
  );
}
