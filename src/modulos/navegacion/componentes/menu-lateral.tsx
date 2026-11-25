"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import { LogoAmbrosia } from "@/shared/componentes";
import NextLink from "next/link";
import { colores, espacios } from "@/styles";
import { BotonCerrarSesion } from "./boton-cerrar-sesion";
import { ListaSecciones } from "./lista-secciones";
import { textosNavegacion } from "./navegacion.textos";
import type { ContadoresMenu, IdSeccion, SeccionNavegacion } from "./secciones-navegacion";

export interface PropsMenuLateral {
  secciones: readonly SeccionNavegacion[];
  seccionActiva: IdSeccion | null;
  contadores: ContadoresMenu | null;
  rutaInicial: string;
}

export function MenuLateral({
  secciones,
  seccionActiva,
  contadores,
  rutaInicial,
}: PropsMenuLateral) {
  return (
    <Box
      component="aside"
      data-testid="menu-lateral"
      sx={{
        position: "sticky",
        top: 0,
        width: espacios.anchos.menuLateralAdmin,
        flexShrink: 0,
        height: "100dvh",
        overflowY: "auto",
        backgroundColor: colores.superficie,
        borderRight: `1px solid ${colores.borde}`,
      }}
    >
      <Stack sx={{ minHeight: "100%", p: 2, gap: 2.5 }}>
        <Box
          component={NextLink}
          href={rutaInicial}
          aria-label={textosNavegacion.irAlInicio}
          sx={{ px: 0.5, alignSelf: "flex-start", lineHeight: 0 }}
        >
          <LogoAmbrosia ancho={140} prioridad />
        </Box>
        <Stack sx={{ gap: 0.5 }}>
          <ListaSecciones
            secciones={secciones}
            seccionActiva={seccionActiva}
            contadores={contadores}
          />
          <BotonCerrarSesion />
        </Stack>
      </Stack>
    </Box>
  );
}
