"use client";

import ButtonBase from "@mui/material/ButtonBase";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { Icono } from "@/shared/componentes";
import { colores, espacios, familias, radios } from "@/styles";
import { ConfirmacionCerrarSesion } from "./confirmacion-cerrar-sesion";
import { textosNavegacion } from "./navegacion.textos";

export function BotonCerrarSesion() {
  const [confirmando, setConfirmando] = useState(false);

  return (
    <>
      <ButtonBase
        type="button"
        onClick={() => setConfirmando(true)}
        focusRipple
        sx={{
          width: "100%",
          minHeight: espacios.alturas.itemMenuAdmin,
          px: 1.5,
          gap: 1.25,
          justifyContent: "flex-start",
          borderRadius: `${radios.itemMenu}px`,
          color: colores.textoSuave,
          fontFamily: familias.texto,
          fontSize: 14,
          fontWeight: 700,
          "&:hover": { backgroundColor: colores.suave },
          "&.Mui-focusVisible": { outline: `3px solid ${colores.verdeHoja}`, outlineOffset: 2 },
        }}
      >
        <Icono icono={LogOut} />
        {textosNavegacion.cerrarSesion.boton}
      </ButtonBase>
      <ConfirmacionCerrarSesion abierta={confirmando} alCancelar={() => setConfirmando(false)} />
    </>
  );
}
