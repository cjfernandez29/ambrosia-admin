import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { colores, radios, sombras } from "@/styles";

export interface PropsEsqueletoTarjeta {
  alto?: number;
  lineas?: number;
  conTitulo?: boolean;
  etiqueta?: string;
}

export function EsqueletoTarjeta({
  alto,
  lineas = 3,
  conTitulo = true,
  etiqueta,
}: PropsEsqueletoTarjeta) {
  return (
    <Box
      {...(etiqueta ? { role: "status", "aria-label": etiqueta, "aria-busy": true } : {})}
      data-testid="esqueleto-tarjeta"
      sx={{
        minHeight: alto,
        p: { movil: 2.25, tablet: 3 },
        display: "grid",
        alignContent: "start",
        gap: 1.25,
        backgroundColor: colores.superficie,
        border: `1px solid ${colores.borde}`,
        borderRadius: `${radios.tarjeta}px`,
        boxShadow: sombras.tarjeta,
      }}
    >
      {conTitulo ? <Skeleton variant="text" width="45%" height={30} /> : null}
      {Array.from({ length: lineas }, (_, indice) => (
        <Skeleton
          key={indice}
          variant="text"
          width={indice === lineas - 1 ? "60%" : "100%"}
          height={20}
        />
      ))}
    </Box>
  );
}
