"use client";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import { Menu, X } from "lucide-react";
import NextLink from "next/link";
import type { Ref } from "react";
import type { UsuarioSesion } from "@/modulos/autenticacion";
import { Icono, LogoAmbrosia } from "@/shared/componentes";
import { colores, consultaMenuLateralFijo, espacios } from "@/styles";
import { ID_MENU_DESPLEGABLE } from "./menu-desplegable";
import { MenuUsuario } from "./menu-usuario";
import { textosNavegacion } from "./navegacion.textos";

export interface PropsBarraSuperior {
  usuario: UsuarioSesion;
  rutaInicial: string;
  menuAbierto: boolean;
  alAlternarMenu: () => void;
  refBotonMenu?: Ref<HTMLButtonElement>;
}

export function BarraSuperior({
  usuario,
  rutaInicial,
  menuAbierto,
  alAlternarMenu,
  refBotonMenu,
}: PropsBarraSuperior) {
  const { margenPantalla, alturas } = espacios;

  return (
    <Box
      component="header"
      data-testid="barra-superior"
      sx={{
        position: "sticky",
        top: 0,
        zIndex: (tema) => tema.zIndex.appBar,
        height: { movil: alturas.barraSuperiorAdminMovil, tablet: alturas.barraSuperiorAdmin },
        px: {
          movil: `${margenPantalla.movil.horizontal}px`,
          tablet: `${margenPantalla.tablet.horizontal}px`,
        },
        display: "flex",
        [consultaMenuLateralFijo]: { display: "none" },
        alignItems: "center",
        justifyContent: "space-between",
        gap: 2,
        backgroundColor: colores.superficie,
        borderBottom: `1px solid ${colores.borde}`,
      }}
    >
      <Box
        component={NextLink}
        href={rutaInicial}
        aria-label={textosNavegacion.irAlInicio}
        sx={{ lineHeight: 0, flexShrink: 0 }}
      >
        <LogoAmbrosia ancho={112} prioridad />
      </Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
        <MenuUsuario usuario={usuario} compactoEnMovil />
        <IconButton
          ref={refBotonMenu}
          onClick={alAlternarMenu}
          aria-label={menuAbierto ? textosNavegacion.cerrarMenu : textosNavegacion.abrirMenu}
          aria-expanded={menuAbierto}
          aria-controls={ID_MENU_DESPLEGABLE}
          sx={{
            flexShrink: 0,
            width: espacios.areaTactil,
            height: espacios.areaTactil,
            color: colores.verdeBosque,
            border: `1px solid ${colores.borde}`,
          }}
        >
          <Icono icono={menuAbierto ? X : Menu} />
        </IconButton>
      </Box>
    </Box>
  );
}
