"use client";

import Box from "@mui/material/Box";
import Snackbar, { type SnackbarCloseReason } from "@mui/material/Snackbar";
import SnackbarContent from "@mui/material/SnackbarContent";
import { Check } from "lucide-react";
import type { SyntheticEvent } from "react";
import { colores, espacios } from "@/styles";
import { useAvisos } from "../hooks/use-avisos";
import { Icono } from "./icono";

export const DURACION_AVISO_MS = 2400;

export function AvisoBreve() {
  const actual = useAvisos((estado) => estado.actual);
  const cerrar = useAvisos((estado) => estado.cerrar);

  function alCerrar(_evento: SyntheticEvent | Event, razon?: SnackbarCloseReason) {
    if (razon === "clickaway") return;
    cerrar();
  }

  return (
    <Snackbar
      key={actual?.id}
      open={actual !== null}
      autoHideDuration={DURACION_AVISO_MS}
      onClose={alCerrar}
      sx={{
        bottom: {
          movil: `${espacios.alturas.barraInferior + 16}px`,
          tablet: "24px",
        },
      }}
    >
      <SnackbarContent
        role="status"
        aria-live="polite"
        message={
          <Box component="span" sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
            <Box
              component="span"
              sx={{
                width: 26,
                height: 26,
                flexShrink: 0,
                display: "grid",
                placeItems: "center",
                borderRadius: "50%",
                backgroundColor: colores.verdeHoja,
                color: colores.blanco,
              }}
            >
              <Icono icono={Check} tamano={16} />
            </Box>
            {actual?.texto}
          </Box>
        }
      />
    </Snackbar>
  );
}
