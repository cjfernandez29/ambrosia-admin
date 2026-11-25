"use client";

import IconButton from "@mui/material/IconButton";
import { Trash2 } from "lucide-react";
import { Icono } from "@/shared/componentes";

export interface PropsBotonQuitar {
  etiqueta: string;
  deshabilitado?: boolean;
  alQuitar: () => void;
}

export function BotonQuitar({ etiqueta, deshabilitado = false, alQuitar }: PropsBotonQuitar) {
  return (
    <IconButton
      aria-label={etiqueta}
      disabled={deshabilitado}
      onClick={alQuitar}
      sx={{ width: 44, height: 44, flexShrink: 0 }}
    >
      <Icono icono={Trash2} />
    </IconButton>
  );
}
