"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import NextLink from "next/link";
import { useId, useState } from "react";
import type { UsuarioSesion } from "@/modulos/autenticacion";
import { AvatarIniciales, Icono } from "@/shared/componentes";
import { RUTAS } from "@/shared/config/routes";
import { colores, espacios, radios } from "@/styles";
import { ConfirmacionCerrarSesion } from "./confirmacion-cerrar-sesion";
import { textosNavegacion } from "./navegacion.textos";
import { UsuarioMenu } from "./usuario-menu";

const textos = textosNavegacion.menuUsuario;

export interface PropsMenuUsuario {
  usuario: UsuarioSesion;
  compactoEnMovil?: boolean;
}

export function MenuUsuario({ usuario, compactoEnMovil = false }: PropsMenuUsuario) {
  const idBoton = useId();
  const idMenu = useId();
  const [ancla, setAncla] = useState<HTMLElement | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const abierto = ancla !== null;
  const cerrar = () => setAncla(null);

  return (
    <>
      <ButtonBase
        id={idBoton}
        type="button"
        aria-label={textos.abrir(usuario.nombre)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={abierto ? idMenu : undefined}
        onClick={(evento) => setAncla(evento.currentTarget)}
        focusRipple
        sx={{
          minWidth: 0,
          maxWidth: "100%",
          minHeight: compactoEnMovil
            ? { movil: espacios.areaTactil, tablet: espacios.alturas.botonUsuarioAdmin }
            : espacios.alturas.botonUsuarioAdmin,
          py: compactoEnMovil ? { movil: 0, tablet: 0.75 } : 0.75,
          px: compactoEnMovil ? { movil: 0, tablet: 1 } : 1,
          gap: 1,
          justifyContent: "flex-start",
          textAlign: "left",
          borderRadius: `${radios.itemMenu}px`,
          color: colores.verdeBosque,
          "&:hover": { backgroundColor: colores.suave },
          "&.Mui-focusVisible": { outline: `3px solid ${colores.verdeHoja}`, outlineOffset: 2 },
        }}
      >
        {compactoEnMovil ? (
          <Box
            data-testid="usuario-compacto"
            sx={{ display: { movil: "inline-flex", tablet: "none" } }}
          >
            <AvatarIniciales iniciales={usuario.iniciales} />
          </Box>
        ) : null}
        <Box
          data-testid="usuario-completo"
          sx={{
            display: compactoEnMovil ? { movil: "none", tablet: "flex" } : "flex",
            alignItems: "center",
            gap: 1,
            minWidth: 0,
          }}
        >
          <UsuarioMenu usuario={usuario} />
          <Icono icono={ChevronDown} tamano={16} color="textoSuave" />
        </Box>
      </ButtonBase>
      <Menu
        id={idMenu}
        anchorEl={ancla}
        open={abierto}
        onClose={cerrar}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ list: { "aria-labelledby": idBoton } }}
      >
        <MenuItem component={NextLink} href={RUTAS.miPerfil} onClick={cerrar}>
          <Icono icono={UserRound} />
          {textos.miPerfil}
        </MenuItem>
        <MenuItem
          onClick={() => {
            cerrar();
            setConfirmando(true);
          }}
        >
          <Icono icono={LogOut} />
          {textos.cerrarSesion}
        </MenuItem>
      </Menu>
      <ConfirmacionCerrarSesion abierta={confirmando} alCancelar={() => setConfirmando(false)} />
    </>
  );
}
