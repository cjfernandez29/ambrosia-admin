"use client";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { Eye, Trash2 } from "lucide-react";
import { Icono, Interruptor } from "@/shared/componentes";
import { formatearPrecio } from "@/shared/utils/currency";
import { colores } from "@/styles";
import { cantidadDe, type PlatoDelMenu, type SeccionMenu } from "../dominio/menu-del-dia";
import { textosMenuDelDia } from "./menu-del-dia.textos";

export interface PropsFilaPlatoMenu {
  plato: PlatoDelMenu;
  unidad: SeccionMenu["unidad"];
  ocupado: boolean;
  alVerDetalle: () => void;
  alQuitar: () => void;
  alCambiarActivo: (activo: boolean) => void;
}

export function FilaPlatoMenu({
  plato,
  unidad,
  ocupado,
  alVerDetalle,
  alQuitar,
  alCambiarActivo,
}: PropsFilaPlatoMenu) {
  return (
    <Box
      component="li"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: { movil: 0.5, tablet: 1 },
        py: 0.75,
        borderTop: `1px solid ${colores.borde}`,
        opacity: plato.activo ? 1 : 0.7,
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="textoTabla" component="p" sx={{ fontWeight: 700 }}>
          {plato.nombre}
        </Typography>
        <Typography variant="etiqueta" component="p">
          {plato.activo
            ? textosMenuDelDia.meta(
                cantidadDe(plato),
                unidad,
                formatearPrecio(plato.precioCentimos),
              )
            : `${textosMenuDelDia.agotado} · ${textosMenuDelDia.meta(
                cantidadDe(plato),
                unidad,
                formatearPrecio(plato.precioCentimos),
              )}`}
        </Typography>
      </Box>
      <IconButton
        aria-label={textosMenuDelDia.verDetalle(plato.nombre)}
        onClick={alVerDetalle}
        sx={{ width: 44, height: 44 }}
      >
        <Icono icono={Eye} />
      </IconButton>
      <IconButton
        aria-label={textosMenuDelDia.quitar(plato.nombre)}
        onClick={alQuitar}
        sx={{ width: 44, height: 44 }}
      >
        <Icono icono={Trash2} />
      </IconButton>
      <Interruptor
        activo={plato.activo}
        nombre={plato.nombre}
        deshabilitado={ocupado}
        onCambiar={alCambiarActivo}
      />
    </Box>
  );
}
