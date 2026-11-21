import Chip from "@mui/material/Chip";
import { Check } from "lucide-react";
import type { KeyboardEventHandler, Ref } from "react";
import { Icono } from "./icono";

export interface PropsChipOpcion {
  etiqueta: string;
  seleccionado: boolean;
  onClick: () => void;
  deshabilitado?: boolean;
  rol?: "radio" | "checkbox";
  tabIndex?: number;
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
  ref?: Ref<HTMLDivElement>;
}

export function ChipOpcion({
  etiqueta,
  seleccionado,
  onClick,
  deshabilitado = false,
  rol = "checkbox",
  tabIndex,
  onKeyDown,
  ref,
}: PropsChipOpcion) {
  return (
    <Chip
      ref={ref}
      label={etiqueta}
      variant={seleccionado ? "filled" : "outlined"}
      icon={seleccionado ? <Icono icono={Check} tamano={18} /> : undefined}
      onClick={onClick}
      disabled={deshabilitado}
      role={rol}
      aria-checked={seleccionado}
      aria-disabled={deshabilitado || undefined}
      tabIndex={deshabilitado ? -1 : tabIndex}
      onKeyDown={onKeyDown}
    />
  );
}
