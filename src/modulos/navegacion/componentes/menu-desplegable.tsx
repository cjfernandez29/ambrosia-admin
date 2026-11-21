"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import { useEffect, useRef } from "react";
import type { UsuarioSesion } from "@/modulos/autenticacion";
import { colores, espacios } from "@/styles";
import { BotonCerrarSesion } from "./boton-cerrar-sesion";
import { ListaSecciones } from "./lista-secciones";
import type { ContadoresMenu, IdSeccion, SeccionNavegacion } from "./secciones-navegacion";
import { UsuarioMenu } from "./usuario-menu";

export const ID_MENU_DESPLEGABLE = "menu-desplegable";

export interface PropsMenuDesplegable {
  abierto: boolean;
  usuario: UsuarioSesion;
  secciones: readonly SeccionNavegacion[];
  seccionActiva: IdSeccion | null;
  contadores: ContadoresMenu | null;
  alCerrar: (opciones?: { devolverFoco?: boolean }) => void;
}

export function MenuDesplegable({
  abierto,
  usuario,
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
        top: espacios.alturas.barraSuperiorAdminMovil,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: (tema) => tema.zIndex.appBar,
        overflowY: "auto",
        backgroundColor: colores.superficie,
        p: `${espacios.margenPantalla.movil.horizontal}px`,
      }}
    >
      <Stack spacing={2}>
        <ListaSecciones
          secciones={secciones}
          seccionActiva={seccionActiva}
          contadores={contadores}
          alNavegar={() => alCerrar()}
        />
        <Stack spacing={1} sx={{ pt: 1.5, borderTop: `1px solid ${colores.borde}` }}>
          <Box sx={{ px: 0.5 }}>
            <UsuarioMenu usuario={usuario} />
          </Box>
          <BotonCerrarSesion />
        </Stack>
      </Stack>
    </Box>
  );
}
