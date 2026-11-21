import Box from "@mui/material/Box";
import type { ReactNode } from "react";
import { coloresEtapaPedido, espacios, familias, radios, type TonoEtapa } from "@/styles";

export interface PropsPastillaEstado {
  tono: TonoEtapa;
  children: ReactNode;
}

export function PastillaEstado({ tono, children }: PropsPastillaEstado) {
  const { fondo, texto } = coloresEtapaPedido[tono];

  return (
    <Box
      component="span"
      data-tono={tono}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        height: espacios.alturas.pastillaEstado,
        px: 1.5,
        borderRadius: `${radios.chip}px`,
        backgroundColor: fondo,
        color: texto,
        fontFamily: familias.texto,
        fontSize: 12,
        fontWeight: 800,
        whiteSpace: "nowrap",
        textDecoration: tono === "pago_rechazado" ? "line-through" : "none",
      }}
    >
      {children}
    </Box>
  );
}
