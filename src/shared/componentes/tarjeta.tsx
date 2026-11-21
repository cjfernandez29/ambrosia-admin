import Card from "@mui/material/Card";
import type { ElementType, ReactNode } from "react";
import { colores, radios, sombras } from "@/styles";

export type VarianteTarjeta = "blanca" | "verde" | "suave" | "aviso";

export interface PropsTarjeta {
  variante?: VarianteTarjeta;
  relleno?: number;
  grande?: boolean;
  component?: ElementType;
  children: ReactNode;
}

const estilosPorVariante: Record<VarianteTarjeta, Record<string, string>> = {
  blanca: {},
  verde: {
    backgroundColor: colores.verdeBosque,
    color: colores.blanco,
    border: "none",
    boxShadow: sombras.tarjetaVerde,
  },
  suave: {
    backgroundColor: colores.suave,
    boxShadow: "none",
  },
  aviso: {
    backgroundColor: colores.avisoFondo,
    borderColor: colores.avisoBorde,
    boxShadow: "none",
  },
};

export function Tarjeta({
  variante = "blanca",
  relleno,
  grande = false,
  component = "div",
  children,
}: PropsTarjeta) {
  return (
    <Card
      component={component}
      sx={{
        position: "relative",
        overflow: "hidden",
        borderRadius: `${grande ? radios.tarjetaGrande : radios.tarjeta}px`,
        p: relleno ?? { movil: 2.25, tablet: 3 },
        ...estilosPorVariante[variante],
      }}
    >
      {children}
    </Card>
  );
}
