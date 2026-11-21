"use client";

import Switch from "@mui/material/Switch";
import { textosComponentes } from "./componentes.textos";

export interface PropsInterruptor {
  activo: boolean;
  nombre: string;
  onCambiar: (activo: boolean) => void;
  deshabilitado?: boolean;
}

export function Interruptor({
  activo,
  nombre,
  onCambiar,
  deshabilitado = false,
}: PropsInterruptor) {
  const etiqueta = activo
    ? textosComponentes.interruptor.desactivar(nombre)
    : textosComponentes.interruptor.activar(nombre);

  return (
    <Switch
      checked={activo}
      disabled={deshabilitado}
      onChange={(_evento, valor) => onCambiar(valor)}
      slotProps={{ input: { role: "switch", "aria-label": etiqueta } }}
    />
  );
}
