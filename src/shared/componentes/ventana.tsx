"use client";

import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import IconButton from "@mui/material/IconButton";
import type { SxProps, Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { X } from "lucide-react";
import { useId, type ReactNode } from "react";
import { colores, espacios, radios } from "@/styles";
import { useDispositivo } from "../hooks/use-dispositivo";
import { textosComponentes } from "./componentes.textos";
import { Icono } from "./icono";

export type FormaVentana = "centrada" | "completa-en-movil" | "hoja-en-movil";

export interface PropsVentana {
  abierta: boolean;
  alCerrar: () => void;
  titulo: string;
  subtitulo?: string;
  forma?: FormaVentana;
  ancho?: number;
  acciones?: ReactNode;
  children?: ReactNode;
}

const estiloHojaInferior: SxProps<Theme> = {
  m: 0,
  overflow: "hidden",
  width: "100%",
  maxWidth: "100%",
  position: "fixed",
  bottom: 0,
  borderRadius: `${radios.hojaInferior}px ${radios.hojaInferior}px 0 0`,
};

export function Ventana({
  abierta,
  alCerrar,
  titulo,
  subtitulo,
  forma = "centrada",
  ancho = espacios.anchos.ventanaControl,
  acciones,
  children,
}: PropsVentana) {
  const idTitulo = useId();
  const idSubtitulo = useId();
  const esMovil = useDispositivo() === "movil";
  const pantallaCompleta = esMovil && forma === "completa-en-movil";
  const hojaInferior = esMovil && forma === "hoja-en-movil";

  return (
    <Dialog
      open={abierta}
      onClose={alCerrar}
      fullScreen={pantallaCompleta}
      aria-labelledby={idTitulo}
      aria-describedby={subtitulo ? idSubtitulo : undefined}
      slotProps={{
        paper: {
          sx: hojaInferior
            ? estiloHojaInferior
            : pantallaCompleta
              ? { overflow: "hidden" }
              : { width: "100%", maxWidth: ancho, m: 2, overflow: "hidden" },
        },
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "flex-start",
          gap: 1.5,
          px: { movil: 2.25, tablet: 3 },
          pt: { movil: 2.25, tablet: 3 },
          pb: 1.5,
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography id={idTitulo} variant="h2" component="h2">
            {titulo}
          </Typography>
          {subtitulo ? (
            <Typography
              id={idSubtitulo}
              variant="cuerpo"
              sx={{ color: colores.textoSuave, mt: 1.25 }}
            >
              {subtitulo}
            </Typography>
          ) : null}
        </Box>
        <IconButton
          onClick={alCerrar}
          aria-label={textosComponentes.ventana.cerrar}
          sx={{
            width: espacios.areaTactil,
            height: espacios.areaTactil,
            color: colores.verdeBosque,
            backgroundColor: colores.superficie,
            border: `1px solid ${colores.borde}`,
            "&:hover": { backgroundColor: colores.suave },
          }}
        >
          <Icono icono={X} />
        </IconButton>
      </Box>
      {children ? (
        <DialogContent
          sx={{
            px: { movil: 2.25, tablet: 3 },
            pt: 1.25,
            pb: acciones ? 1 : 2.75,
            overflowX: "hidden",
            overflowY: "auto",
          }}
        >
          {children}
        </DialogContent>
      ) : null}
      {acciones ? (
        <DialogActions
          sx={{
            px: { movil: 2.25, tablet: 3 },
            pb: { movil: 2.25, tablet: 3 },
            pt: 1.5,
            gap: 1.5,
            flexWrap: "wrap",
            "& > :not(style) ~ :not(style)": { ml: 0 },
          }}
        >
          {acciones}
        </DialogActions>
      ) : null}
    </Dialog>
  );
}
