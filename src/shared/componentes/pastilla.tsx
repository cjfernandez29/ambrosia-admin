import Box from "@mui/material/Box";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { colores, familias, radios } from "@/styles";
import { Icono, type ColorIcono } from "./icono";

export type VariantePastilla = "precio" | "kcal" | "macro" | "info" | "alergia";

export interface PropsPastilla {
  variante: VariantePastilla;
  icono?: LucideIcon;
  ajustable?: boolean;
  children: ReactNode;
}

const estilos: Record<VariantePastilla, { fondo: string; texto: string; icono: ColorIcono }> = {
  precio: { fondo: colores.fondoPrecio, texto: colores.verdeBosque, icono: "verdeBosque" },
  kcal: { fondo: colores.verdeBosque, texto: colores.miel, icono: "miel" },
  macro: { fondo: colores.suave, texto: colores.verdeBosque, icono: "verdeTexto" },
  info: { fondo: colores.fondoPastilla, texto: colores.verdeBosque, icono: "verdeTexto" },
  alergia: { fondo: colores.fondoAlergia, texto: colores.verdeBosque, icono: "iconoMiel" },
};

export function Pastilla({ variante, icono, ajustable = false, children }: PropsPastilla) {
  const estilo = estilos[variante];

  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.625,
        px: 1.25,
        py: 0.5,
        borderRadius: `${radios.chip}px`,
        backgroundColor: estilo.fondo,
        color: estilo.texto,
        fontFamily: familias.texto,
        fontWeight: 800,
        fontSize: 13,
        lineHeight: 1.3,
        fontVariantNumeric: "tabular-nums",
        whiteSpace: ajustable ? "normal" : "nowrap",
      }}
    >
      {icono ? <Icono icono={icono} tamano={15} color={estilo.icono} /> : null}
      {children}
    </Box>
  );
}
