import Box from "@mui/material/Box";
import { colores, espacios, familias, radios } from "@/styles";
import { textosComponentes } from "./componentes.textos";

export interface PropsInsigniaContador {
  cantidad: number;
  descripcion: string;
}

export function InsigniaContador({ cantidad, descripcion }: PropsInsigniaContador) {
  if (!Number.isFinite(cantidad) || cantidad <= 0) return null;
  const valor = Math.floor(cantidad);

  return (
    <Box
      component="span"
      role="status"
      aria-label={textosComponentes.insignia.etiqueta(valor, descripcion)}
      sx={{
        minWidth: espacios.alturas.insignia,
        height: espacios.alturas.insignia,
        borderRadius: `${radios.chip}px`,
        px: 0.875,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colores.miel,
        color: colores.verdeBosque,
        fontFamily: familias.texto,
        fontSize: 12,
        fontWeight: 800,
        fontVariantNumeric: "tabular-nums",
        flexShrink: 0,
      }}
    >
      {valor}
    </Box>
  );
}
