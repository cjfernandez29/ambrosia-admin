import type { LucideIcon } from "lucide-react";
import { colores } from "@/styles";

export const TRAZO_ICONO = 1.9;

export type ColorIcono = keyof typeof colores;

export interface PropsIcono {
  icono: LucideIcon;
  tamano?: number;
  color?: ColorIcono;
  etiqueta?: string;
}

export function Icono({ icono: IconoLucide, tamano = 20, color, etiqueta }: PropsIcono) {
  const accesibilidad = etiqueta
    ? ({ role: "img", "aria-label": etiqueta } as const)
    : ({ "aria-hidden": true } as const);

  return (
    <IconoLucide
      size={tamano}
      strokeWidth={TRAZO_ICONO}
      color={color ? colores[color] : "currentColor"}
      focusable="false"
      {...accesibilidad}
    />
  );
}
