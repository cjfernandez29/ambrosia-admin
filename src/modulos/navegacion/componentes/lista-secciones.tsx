"use client";

import Box from "@mui/material/Box";
import { useState } from "react";
import { useContadoresDelMenu } from "./contexto-contadores";
import { GrupoMenu } from "./grupo-menu";
import { ItemMenu } from "./item-menu";
import { textosNavegacion } from "./navegacion.textos";
import {
  agruparSecciones,
  grupoDeSeccion,
  type IdGrupo,
  type IdSeccion,
  type SeccionNavegacion,
} from "./secciones-navegacion";

export interface PropsListaSecciones {
  secciones: readonly SeccionNavegacion[];
  seccionActiva: IdSeccion | null;
  alNavegar?: () => void;
}

export function ListaSecciones({
  secciones,
  seccionActiva,
  alNavegar,
}: PropsListaSecciones) {
  const contadores = useContadoresDelMenu();
  const [abierto, setAbierto] = useState<{ grupo: IdGrupo | null; seccion: IdSeccion | null }>(
    () => ({ grupo: grupoDeSeccion(seccionActiva), seccion: seccionActiva }),
  );
  const grupoAbierto =
    abierto.seccion === seccionActiva ? abierto.grupo : grupoDeSeccion(seccionActiva);
  const { sueltas, grupos } = agruparSecciones(secciones);

  return (
    <Box component="nav" aria-label={textosNavegacion.navegacionPrincipal} sx={{ minWidth: 0 }}>
      <Box
        component="ul"
        sx={{
          listStyle: "none",
          m: 0,
          p: 0,
          display: "flex",
          flexDirection: "column",
          gap: 0.5,
        }}
      >
        {sueltas.map((seccion) => (
          <Box component="li" key={seccion.id} sx={{ flexShrink: 0 }}>
            <ItemMenu
              seccion={seccion}
              activo={seccion.id === seccionActiva}
              contador={
                seccion.claveContador && contadores
                  ? (contadores[seccion.claveContador] ?? null)
                  : null
              }
              alNavegar={alNavegar}
            />
          </Box>
        ))}
        {grupos.map((grupo) => (
          <GrupoMenu
            key={grupo.id}
            grupo={grupo}
            abierto={grupo.id === grupoAbierto}
            seccionActiva={seccionActiva}
            contadores={contadores}
            alAlternar={() =>
              setAbierto({
                grupo: grupo.id === grupoAbierto ? null : grupo.id,
                seccion: seccionActiva,
              })
            }
            alNavegar={alNavegar}
          />
        ))}
      </Box>
    </Box>
  );
}
