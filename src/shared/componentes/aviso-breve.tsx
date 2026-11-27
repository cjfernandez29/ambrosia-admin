"use client";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Snackbar, { type SnackbarCloseReason } from "@mui/material/Snackbar";
import SnackbarContent from "@mui/material/SnackbarContent";
import { Check, X } from "lucide-react";
import type { SyntheticEvent } from "react";
import { colores, espacios } from "@/styles";
import { useAvisos } from "../hooks/use-avisos";
import { textosComponentes } from "./componentes.textos";
import { Icono } from "./icono";

export const DURACION_AVISO_MS = 3000;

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
      anchorOrigin={{ vertical: "top", horizontal: "right" }}
      sx={{
        top: {
          movil: `${espacios.alturas.barraSuperiorAdminMovil + 8}px`,
          tablet: `${espacios.alturas.barraSuperiorAdmin + 12}px`,
        },
        left: { movil: "8px", tablet: "auto" },
        right: { movil: "8px", tablet: "24px" },
        width: {
          tablet: "50%",
          escritorio: "25%",
          escritorioAmplio: "20%",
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
        action={
          <IconButton
            aria-label={textosComponentes.aviso.cerrar}
            onClick={cerrar}
            size="small"
            sx={{ color: colores.blanco }}
          >
            <Icono icono={X} tamano={18} />
          </IconButton>
        }
      />
    </Snackbar>
  );
}
