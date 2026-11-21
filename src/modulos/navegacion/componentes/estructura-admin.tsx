"use client";

import Box from "@mui/material/Box";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { rutaInicialDe, useSesion } from "@/modulos/autenticacion";
import { useDispositivo } from "@/shared/hooks";
import { colores } from "@/styles";
import { BarraSuperior } from "./barra-superior";
import { MenuDesplegable } from "./menu-desplegable";
import { MenuLateral } from "./menu-lateral";
import { SaltarAlContenido } from "./saltar-al-contenido";
import { obtenerSeccionActiva } from "./seccion-activa";
import { seccionesDe, type ContadoresMenu } from "./secciones-navegacion";

export interface PropsEstructuraAdmin {
  contadores: ContadoresMenu | null;
  children: ReactNode;
}

export function EstructuraAdmin({ contadores, children }: PropsEstructuraAdmin) {
  const dispositivo = useDispositivo();
  const ruta = usePathname();
  const { usuario } = useSesion();
  const [menu, setMenu] = useState({ abierto: false, ruta });
  const botonMenu = useRef<HTMLButtonElement>(null);

  const cerrarMenu = useCallback(
    (opciones?: { devolverFoco?: boolean }) => {
      setMenu({ abierto: false, ruta });
      if (opciones?.devolverFoco) botonMenu.current?.focus();
    },
    [ruta],
  );

  if (!usuario) return null;

  const datos = {
    usuario,
    secciones: seccionesDe(usuario.rol),
    seccionActiva: obtenerSeccionActiva(ruta),
    contadores,
    rutaInicial: rutaInicialDe(usuario.rol),
  };
  const contenido = <Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>;

  if (dispositivo === "escritorio" || dispositivo === "escritorioAmplio") {
    return (
      <Box sx={{ minHeight: "100dvh", backgroundColor: colores.fondoAdmin }}>
        <SaltarAlContenido />
        <Box sx={{ display: "flex", minHeight: "100dvh" }}>
          <MenuLateral {...datos} />
          {contenido}
        </Box>
      </Box>
    );
  }

  if (dispositivo === "tablet") {
    return (
      <Box sx={{ minHeight: "100dvh", backgroundColor: colores.fondoAdmin }}>
        <SaltarAlContenido />
        <BarraSuperior forma="tablet" {...datos} />
        {contenido}
      </Box>
    );
  }

  const menuAbierto = menu.abierto && menu.ruta === ruta;

  return (
    <Box sx={{ minHeight: "100dvh", backgroundColor: colores.fondoAdmin }}>
      <SaltarAlContenido />
      <BarraSuperior
        forma="movil"
        usuario={usuario}
        rutaInicial={datos.rutaInicial}
        menuAbierto={menuAbierto}
        alAlternarMenu={() =>
          menuAbierto ? cerrarMenu({ devolverFoco: true }) : setMenu({ abierto: true, ruta })
        }
        refBotonMenu={botonMenu}
      />
      <MenuDesplegable abierto={menuAbierto} alCerrar={cerrarMenu} {...datos} />
      {contenido}
    </Box>
  );
}
