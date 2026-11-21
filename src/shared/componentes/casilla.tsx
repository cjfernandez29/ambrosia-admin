import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { colores, espacios } from "@/styles";

export interface PropsCasilla {
  marcada: boolean;
  onCambiar: (marcada: boolean) => void;
  children: ReactNode;
  nombre?: string;
  deshabilitada?: boolean;
}

export function Casilla({
  marcada,
  onCambiar,
  children,
  nombre,
  deshabilitada = false,
}: PropsCasilla) {
  return (
    <Box
      component="label"
      sx={{
        display: "flex",
        alignItems: "flex-start",
        gap: 1,
        minHeight: espacios.areaTactil,
        cursor: deshabilitada ? "not-allowed" : "pointer",
        opacity: deshabilitada ? 0.55 : 1,
      }}
    >
      <Checkbox
        name={nombre}
        checked={marcada}
        disabled={deshabilitada}
        onChange={(evento) => onCambiar(evento.target.checked)}
        sx={{ p: 1.25, mt: -0.75, ml: -1.25 }}
      />
      <Typography
        variant="cuerpo"
        component="span"
        sx={{ color: colores.textoSuave, fontSize: 14 }}
      >
        {children}
      </Typography>
    </Box>
  );
}
