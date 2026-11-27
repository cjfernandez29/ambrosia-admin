import Box from "@mui/material/Box";
import { EsqueletoLista, EsqueletoTarjeta } from "@/shared/componentes";

export function EsqueletoFichaCliente({ etiqueta }: { etiqueta: string }) {
  return (
    <Box role="status" aria-label={etiqueta} aria-busy sx={{ display: "grid", gap: 2 }}>
      <EsqueletoTarjeta lineas={2} />
      <EsqueletoLista
        elementos={2}
        lineas={4}
        columnas={{ movil: "1fr", escritorio: "repeat(2, minmax(0, 1fr))" }}
      />
      <EsqueletoTarjeta alto={240} lineas={5} />
    </Box>
  );
}
