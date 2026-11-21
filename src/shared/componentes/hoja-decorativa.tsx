import Box from "@mui/material/Box";
import { Leaf } from "lucide-react";
import { Icono } from "./icono";

export interface PropsHojaDecorativa {
  opacidad?: number;
  tamano?: number;
}

export function HojaDecorativa({ opacidad = 0.28, tamano = 140 }: PropsHojaDecorativa) {
  return (
    <Box
      aria-hidden
      sx={{
        position: "absolute",
        right: -tamano * 0.18,
        bottom: -tamano * 0.18,
        opacity: opacidad,
        pointerEvents: "none",
        lineHeight: 0,
        transform: "rotate(-12deg)",
      }}
    >
      <Icono icono={Leaf} tamano={tamano} color="verdeHoja" />
    </Box>
  );
}
