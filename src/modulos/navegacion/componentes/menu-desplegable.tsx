"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import { useEffect, useRef } from "react";
import { colores, espacios, sombras } from "@/styles";
import { BotonCerrarSesion } from "./boton-cerrar-sesion";
import { ListaSecciones } from "./lista-secciones";
import type { ContadoresMenu, IdSeccion, SeccionNavegacion } from "./secciones-navegacion";

export const ID_MENU_DESPLEGABLE = "menu-desplegable";

export interface PropsMenuDesplegable {
  abierto: boolean;
  secciones: readonly SeccionNavegacion[];
  seccionActiva: IdSeccion | null;
  contadores: ContadoresMenu | null;
  alCerrar: (opciones?: { devolverFoco?: boolean }) => void;
}

export function MenuDesplegable({
  abierto,
  secciones,
  seccionActiva,
  contadores,
  alCerrar,
}: PropsMenuDesplegable) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    panel.current?.querySelector<HTMLElement>("a, button")?.focus();
    function alPresionar(evento: KeyboardEvent) {
      if (evento.key === "Escape") alCerrar({ devolverFoco: true });
    }
    document.addEventListener("keydown", alPresionar);
    return () => document.removeEventListener("keydown", alPresionar);
  }, [abierto, alCerrar]);

  if (!abierto) return null;

  return (
    <Box
      ref={panel}
      id={ID_MENU_DESPLEGABLE}
      data-testid="menu-desplegable"
      sx={{
        position: "fixed",
        top: {
          movil: espacios.alturas.barraSuperiorAdminMovil,
          tablet: espacios.alturas.barraSuperiorAdmin,
        },
        left: 0,
        right: { movil: 0, tablet: "auto" },
        width: { tablet: espacios.anchos.menuLateralAdmin },
        bottom: 0,
        zIndex: (tema) => tema.zIndex.appBar,
        overflowY: "auto",
        backgroundColor: colores.superficie,
        borderRight: { tablet: `1px solid ${colores.borde}` },
        boxShadow: { tablet: sombras.menuDesplegable },
        p: `${espacios.margenPantalla.movil.horizontal}px`,
      }}
    >
      <Stack sx={{ gap: 0.5 }}>
        <ListaSecciones
          secciones={secciones}
          seccionActiva={seccionActiva}
          contadores={contadores}
          alNavegar={() => alCerrar()}
        />
        <BotonCerrarSesion />
      </Stack>
    </Box>
  );
}
