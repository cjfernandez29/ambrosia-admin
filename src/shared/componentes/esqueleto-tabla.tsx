import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { colores, radios, sombras } from "@/styles";

export interface PropsEsqueletoTabla {
  columnas?: number;
  filas?: number;
  etiqueta?: string;
}

const ALTO_FILA = 52;

export function EsqueletoTabla({ columnas = 5, filas = 8, etiqueta }: PropsEsqueletoTabla) {
  const plantilla = `repeat(${columnas}, minmax(0, 1fr))`;
  return (
    <Box
      {...(etiqueta ? { role: "status", "aria-label": etiqueta, "aria-busy": true } : {})}
      data-testid="esqueleto-tabla"
      sx={{
        backgroundColor: colores.superficie,
        border: `1px solid ${colores.borde}`,
        borderRadius: `${radios.tarjeta}px`,
        boxShadow: sombras.tarjeta,
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: plantilla,
          gap: 2,
          px: 2,
          py: 1.5,
          backgroundColor: colores.suave,
        }}
      >
        {Array.from({ length: columnas }, (_, indice) => (
          <Skeleton key={indice} variant="text" width="70%" height={18} />
        ))}
      </Box>
      {Array.from({ length: filas }, (_, fila) => (
        <Box
          key={fila}
          data-testid="esqueleto-fila"
          sx={{
            display: "grid",
            gridTemplateColumns: plantilla,
            alignItems: "center",
            gap: 2,
            px: 2,
            height: ALTO_FILA,
            borderTop: `1px solid ${colores.borde}`,
          }}
        >
          {Array.from({ length: columnas }, (_, columna) => (
            <Skeleton key={columna} variant="text" width={columna === 0 ? "80%" : "60%"} />
          ))}
        </Box>
      ))}
      <Box sx={{ px: 2, py: 1.5, borderTop: `1px solid ${colores.borde}` }}>
        <Skeleton variant="text" width={180} height={20} />
      </Box>
    </Box>
  );
}
