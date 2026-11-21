"use client";

import Box from "@mui/material/Box";
import Tooltip from "@mui/material/Tooltip";
import { colores, familias, radios } from "@/styles";

export interface PropsPista {
  etiqueta: string;
  texto: string;
  alerta?: boolean;
}

export function Pista({ etiqueta, texto, alerta = false }: PropsPista) {
  return (
    <Tooltip title={texto}>
      <Box
        component="span"
        tabIndex={0}
        aria-label={`${etiqueta}: ${texto}`}
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: 0.625,
          px: 1.125,
          py: 0.5,
          borderRadius: `${radios.chip}px`,
          backgroundColor: alerta ? colores.fondoAlerta : colores.activoSuave,
          color: alerta ? colores.textoAlerta : colores.textoMedio,
          fontFamily: familias.texto,
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: "0.02em",
          cursor: "default",
          "&:focus-visible": { outline: `3px solid ${colores.verdeHoja}`, outlineOffset: 2 },
        }}
      >
        {etiqueta}
      </Box>
    </Tooltip>
  );
}
