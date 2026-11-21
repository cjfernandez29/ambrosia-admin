"use client";

import Box from "@mui/material/Box";
import { ItemMenu, type FormaItemMenu } from "./item-menu";
import { textosNavegacion } from "./navegacion.textos";
import type { ContadoresMenu, IdSeccion, SeccionNavegacion } from "./secciones-navegacion";

export interface PropsListaSecciones {
  secciones: readonly SeccionNavegacion[];
  seccionActiva: IdSeccion | null;
  contadores: ContadoresMenu | null;
  forma?: FormaItemMenu;
  alNavegar?: () => void;
}

export function ListaSecciones({
  secciones,
  seccionActiva,
  contadores,
  forma = "columna",
  alNavegar,
}: PropsListaSecciones) {
  const enFila = forma === "fila";

  return (
    <Box component="nav" aria-label={textosNavegacion.navegacionPrincipal} sx={{ minWidth: 0 }}>
      <Box
        component="ul"
        sx={{
          listStyle: "none",
          m: 0,
          p: enFila ? 0.5 : 0,
          display: "flex",
          flexDirection: enFila ? "row" : "column",
          gap: 0.5,
          overflowX: enFila ? "auto" : "visible",
          scrollbarWidth: "thin",
        }}
      >
        {secciones.map((seccion) => (
          <Box component="li" key={seccion.id} sx={{ flexShrink: 0 }}>
            <ItemMenu
              seccion={seccion}
              activo={seccion.id === seccionActiva}
              contador={
                seccion.claveContador && contadores
                  ? (contadores[seccion.claveContador] ?? null)
                  : null
              }
              forma={forma}
              alNavegar={alNavegar}
            />
          </Box>
        ))}
      </Box>
    </Box>
  );
}
