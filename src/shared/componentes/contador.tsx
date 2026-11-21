import Box from "@mui/material/Box";
import { colores, familias } from "@/styles";

export interface PropsContador {
  valor: number;
  etiqueta: string;
}

export function Contador({ valor, etiqueta }: PropsContador) {
  if (valor <= 0) return null;

  return (
    <Box
      component="span"
      role="img"
      aria-label={etiqueta}
      sx={{
        minWidth: 22,
        height: 22,
        px: 0.75,
        display: "inline-grid",
        placeItems: "center",
        borderRadius: "999px",
        backgroundColor: colores.miel,
        color: colores.verdeBosque,
        fontFamily: familias.texto,
        fontWeight: 800,
        fontSize: 12,
        lineHeight: 1,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {valor > 99 ? "99+" : valor}
    </Box>
  );
}
