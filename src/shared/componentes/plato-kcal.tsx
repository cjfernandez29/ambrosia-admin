import Box from "@mui/material/Box";
import type { LucideIcon } from "lucide-react";
import { colores, coloresTransparentes, familias, sombras } from "@/styles";
import { formatearKcal } from "../utils/kcal";
import { textosComponentes } from "./componentes.textos";
import { Icono } from "./icono";

export type TamanoPlato = 150 | 120 | 92 | 84 | 68 | 60 | 44;

export interface PropsPlatoKcal {
  tamano: TamanoPlato;
  kcal?: number;
  icono?: LucideIcon;
  etiqueta?: string;
}

const medidas: Record<TamanoPlato, { cifra: number; etiqueta: number }> = {
  150: { cifra: 38, etiqueta: 13 },
  120: { cifra: 31, etiqueta: 13 },
  92: { cifra: 24, etiqueta: 12 },
  84: { cifra: 22, etiqueta: 12 },
  68: { cifra: 18, etiqueta: 11 },
  60: { cifra: 16, etiqueta: 10 },
  44: { cifra: 13, etiqueta: 0 },
};

export function PlatoKcal({ tamano, kcal, icono, etiqueta }: PropsPlatoKcal) {
  const conKcal = kcal !== undefined;
  const unidad = etiqueta ?? textosComponentes.platoKcal.unidad;
  const anilloExterior = Math.max(3, Math.round(tamano / 25));
  const { cifra, etiqueta: tamanoEtiqueta } = medidas[tamano];

  const accesibilidad = conKcal
    ? ({ role: "img", "aria-label": `${formatearKcal(kcal)} ${unidad}` } as const)
    : etiqueta
      ? ({ role: "img", "aria-label": etiqueta } as const)
      : ({ "aria-hidden": true } as const);

  return (
    <Box
      {...accesibilidad}
      sx={{
        position: "relative",
        width: tamano,
        height: tamano,
        flexShrink: 0,
        borderRadius: "50%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: `radial-gradient(circle, ${colores.platoCentro} 0 62%, ${colores.platoBorde} 63%)`,
        border: `${anilloExterior}px solid ${colores.platoAnillo}`,
        boxShadow: `0 0 0 1px ${colores.verdeHoja}, ${sombras.tarjetaVerde}`,
        color: colores.miel,
        "&::before": {
          content: '""',
          position: "absolute",
          inset: "9%",
          borderRadius: "50%",
          border: `1px solid ${coloresTransparentes.anilloMiel}`,
          pointerEvents: "none",
        },
      }}
    >
      {conKcal ? (
        <>
          <Box
            component="span"
            aria-hidden
            sx={{
              fontFamily: familias.titulos,
              fontWeight: 600,
              fontSize: cifra,
              lineHeight: 1,
              letterSpacing: "-0.02em",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {formatearKcal(kcal)}
          </Box>
          {tamanoEtiqueta > 0 ? (
            <Box
              component="span"
              aria-hidden
              sx={{ fontWeight: 700, fontSize: tamanoEtiqueta, lineHeight: 1.3 }}
            >
              {unidad}
            </Box>
          ) : null}
        </>
      ) : icono ? (
        <Icono icono={icono} tamano={Math.round(tamano * 0.42)} />
      ) : null}
    </Box>
  );
}
