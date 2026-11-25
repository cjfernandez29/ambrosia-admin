"use client";

import ButtonBase from "@mui/material/ButtonBase";
import { FileText, TriangleAlert } from "lucide-react";
import { Icono } from "@/shared/componentes";
import { colores, familias, radios } from "@/styles";

export type VarianteEtiquetaPedido = "alergias" | "nota";

export interface PropsEtiquetaPedido {
  variante: VarianteEtiquetaPedido;
  texto: string;
  etiqueta: string;
  alPulsar: () => void;
}

const estilos = {
  alergias: { fondo: colores.fondoAlerta, texto: colores.textoAlerta, icono: TriangleAlert },
  nota: { fondo: colores.activoSuave, texto: colores.textoMedio, icono: FileText },
} as const;

export function EtiquetaPedido({ variante, texto, etiqueta, alPulsar }: PropsEtiquetaPedido) {
  const estilo = estilos[variante];

  return (
    <ButtonBase
      aria-label={etiqueta}
      aria-haspopup="dialog"
      onClick={(evento) => {
        evento.stopPropagation();
        alPulsar();
      }}
      onKeyDown={(evento) => evento.stopPropagation()}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.625,
        px: 1.125,
        py: 0.5,
        borderRadius: `${radios.chip}px`,
        backgroundColor: estilo.fondo,
        color: estilo.texto,
        fontFamily: familias.texto,
        fontSize: 11,
        fontWeight: 800,
        letterSpacing: "0.02em",
        lineHeight: 1.3,
        "&:hover": { textDecoration: "underline" },
        "&.Mui-focusVisible": { outline: `3px solid ${colores.verdeHoja}`, outlineOffset: 2 },
      }}
    >
      <Icono icono={estilo.icono} tamano={13} />
      {texto}
    </ButtonBase>
  );
}
