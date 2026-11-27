import Box from "@mui/material/Box";
import { EsqueletoLista } from "@/shared/componentes";

export function EsqueletoDashboard({ etiqueta }: { etiqueta: string }) {
  return (
    <Box role="status" aria-label={etiqueta} aria-busy sx={{ display: "grid", gap: 2 }}>
      <EsqueletoLista
        elementos={4}
        lineas={1}
        columnas={{ movil: "repeat(2, minmax(0, 1fr))", escritorio: "repeat(4, minmax(0, 1fr))" }}
      />
      <EsqueletoLista
        elementos={7}
        lineas={1}
        columnas={{
          movil: "repeat(2, minmax(0, 1fr))",
          tablet: "repeat(4, minmax(0, 1fr))",
          escritorio: "repeat(7, minmax(0, 1fr))",
        }}
      />
      <EsqueletoLista
        elementos={2}
        altoElemento={280}
        lineas={6}
        columnas={{ movil: "1fr", escritorio: "repeat(2, minmax(0, 1fr))" }}
      />
    </Box>
  );
}
