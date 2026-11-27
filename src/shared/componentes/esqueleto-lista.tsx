import Box from "@mui/material/Box";
import type { PuntoQuiebre } from "@/styles";
import { EsqueletoTarjeta } from "./esqueleto-tarjeta";

export interface PropsEsqueletoLista {
  elementos?: number;
  altoElemento?: number;
  lineas?: number;
  columnas?: string | Partial<Record<PuntoQuiebre, string>>;
  etiqueta?: string;
}

export function EsqueletoLista({
  elementos = 3,
  altoElemento,
  lineas = 3,
  columnas = "1fr",
  etiqueta,
}: PropsEsqueletoLista) {
  return (
    <Box
      {...(etiqueta ? { role: "status", "aria-label": etiqueta, "aria-busy": true } : {})}
      data-testid="esqueleto-lista"
      sx={{ display: "grid", gap: 2, gridTemplateColumns: columnas }}
    >
      {Array.from({ length: elementos }, (_, indice) => (
        <EsqueletoTarjeta key={indice} alto={altoElemento} lineas={lineas} />
      ))}
    </Box>
  );
}
