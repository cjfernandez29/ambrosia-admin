import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { CalendarDays } from "lucide-react";
import type { ReactNode } from "react";
import { formatearFechaLarga } from "../utils/dates";
import { colores } from "@/styles";
import { Icono } from "./icono";

export interface PropsEncabezadoAdmin {
  titulo: string;
  fecha?: Date;
  descripcion?: string;
  accion?: ReactNode;
}

export function EncabezadoAdmin({ titulo, fecha, descripcion, accion }: PropsEncabezadoAdmin) {
  return (
    <Box component="header" sx={{ display: "flex", flexDirection: "column", gap: 1.5, mb: 2.5 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
        <Typography variant="tituloPagina" component="h1" sx={{ flex: 1, minWidth: 0 }}>
          {titulo}
        </Typography>
        {fecha ? (
          <Box
            component="p"
            sx={{
              m: 0,
              display: { movil: "none", tablet: "inline-flex" },
              alignItems: "center",
              gap: 1,
              color: colores.textoMedio,
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            <Icono icono={CalendarDays} tamano={18} />
            {formatearFechaLarga(fecha)}
          </Box>
        ) : null}
      </Box>
      {descripcion || accion ? (
        <Box
          sx={{
            display: "flex",
            alignItems: { movil: "stretch", tablet: "center" },
            flexDirection: { movil: "column", tablet: "row" },
            gap: 1.5,
          }}
        >
          {descripcion ? (
            <Typography
              variant="cuerpo"
              component="p"
              sx={{ flex: 1, color: colores.textoSuave, maxWidth: 860 }}
            >
              {descripcion}
            </Typography>
          ) : (
            <Box sx={{ flex: 1 }} />
          )}
          {accion}
        </Box>
      ) : null}
    </Box>
  );
}
