"use client";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import { Menu, X } from "lucide-react";
import NextLink from "next/link";
import type { Ref } from "react";
import type { UsuarioSesion } from "@/modulos/autenticacion";
import { Icono, LogoAmbrosia } from "@/shared/componentes";
import { colores, espacios } from "@/styles";
import { BotonCerrarSesion } from "./boton-cerrar-sesion";
import { ListaSecciones } from "./lista-secciones";
import { ID_MENU_DESPLEGABLE } from "./menu-desplegable";
import { textosNavegacion } from "./navegacion.textos";
import type { ContadoresMenu, IdSeccion, SeccionNavegacion } from "./secciones-navegacion";
import { UsuarioMenu } from "./usuario-menu";

interface PropsBase {
  usuario: UsuarioSesion;
  rutaInicial: string;
}

export interface PropsBarraSuperiorTablet extends PropsBase {
  forma: "tablet";
  secciones: readonly SeccionNavegacion[];
  seccionActiva: IdSeccion | null;
  contadores: ContadoresMenu | null;
}

export interface PropsBarraSuperiorMovil extends PropsBase {
  forma: "movil";
  menuAbierto: boolean;
  alAlternarMenu: () => void;
  refBotonMenu?: Ref<HTMLButtonElement>;
}

export type PropsBarraSuperior = PropsBarraSuperiorTablet | PropsBarraSuperiorMovil;

function Logo({ rutaInicial, ancho }: { rutaInicial: string; ancho: number }) {
  return (
    <Box
      component={NextLink}
      href={rutaInicial}
      aria-label={textosNavegacion.irAlInicio}
      sx={{ lineHeight: 0, flexShrink: 0 }}
    >
      <LogoAmbrosia ancho={ancho} prioridad />
    </Box>
  );
}

export function BarraSuperior(props: PropsBarraSuperior) {
  const { margenPantalla, alturas } = espacios;

  if (props.forma === "movil") {
    const { menuAbierto, alAlternarMenu, refBotonMenu, rutaInicial } = props;
    return (
      <Box
        component="header"
        data-testid="barra-superior"
        sx={{
          position: "sticky",
          top: 0,
          zIndex: (tema) => tema.zIndex.appBar,
          height: alturas.barraSuperiorAdminMovil,
          px: `${margenPantalla.movil.horizontal}px`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: colores.superficie,
          borderBottom: `1px solid ${colores.borde}`,
        }}
      >
        <Logo rutaInicial={rutaInicial} ancho={112} />
        <IconButton
          ref={refBotonMenu}
          onClick={alAlternarMenu}
          aria-label={menuAbierto ? textosNavegacion.cerrarMenu : textosNavegacion.abrirMenu}
          aria-expanded={menuAbierto}
          aria-controls={ID_MENU_DESPLEGABLE}
          sx={{
            width: espacios.areaTactil,
            height: espacios.areaTactil,
            color: colores.verdeBosque,
            border: `1px solid ${colores.borde}`,
          }}
        >
          <Icono icono={menuAbierto ? X : Menu} />
        </IconButton>
      </Box>
    );
  }

  const { usuario, secciones, seccionActiva, contadores, rutaInicial } = props;
  return (
    <Box
      component="header"
      data-testid="barra-superior"
      sx={{
        position: "sticky",
        top: 0,
        zIndex: (tema) => tema.zIndex.appBar,
        backgroundColor: colores.superficie,
        borderBottom: `1px solid ${colores.borde}`,
        px: `${margenPantalla.tablet.horizontal}px`,
      }}
    >
      <Box
        sx={{
          height: alturas.barraSuperiorAdmin,
          display: "flex",
          alignItems: "center",
          gap: 2,
        }}
      >
        <Logo rutaInicial={rutaInicial} ancho={124} />
        <Box sx={{ flex: 1 }} />
        <UsuarioMenu usuario={usuario} />
        <BotonCerrarSesion soloIcono />
      </Box>
      <Box sx={{ pb: 1 }}>
        <ListaSecciones
          secciones={secciones}
          seccionActiva={seccionActiva}
          contadores={contadores}
          forma="fila"
        />
      </Box>
    </Box>
  );
}
