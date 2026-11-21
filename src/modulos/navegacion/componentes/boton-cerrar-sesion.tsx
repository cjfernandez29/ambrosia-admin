"use client";

import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { useCerrarSesion } from "@/modulos/autenticacion";
import { Confirmacion, Icono } from "@/shared/componentes";
import { colores, espacios, familias, radios } from "@/styles";
import { textosNavegacion } from "./navegacion.textos";

const textos = textosNavegacion.cerrarSesion;

export function BotonCerrarSesion({ soloIcono = false }: { soloIcono?: boolean }) {
  const { cerrarSesion, cerrando } = useCerrarSesion();
  const [confirmando, setConfirmando] = useState(false);
  const abrir = () => setConfirmando(true);

  return (
    <>
      {soloIcono ? (
        <IconButton
          onClick={abrir}
          aria-label={textos.boton}
          sx={{
            width: espacios.areaTactil,
            height: espacios.areaTactil,
            color: colores.verdeBosque,
            border: `1px solid ${colores.borde}`,
          }}
        >
          <Icono icono={LogOut} />
        </IconButton>
      ) : (
        <ButtonBase
          type="button"
          onClick={abrir}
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
          {textos.boton}
        </ButtonBase>
      )}
      <Confirmacion
        abierta={confirmando}
        titulo={textos.titulo}
        texto={textos.texto}
        confirmar={textos.confirmar}
        cancelar={textos.cancelar}
        confirmando={cerrando}
        alConfirmar={cerrarSesion}
        alCancelar={() => setConfirmando(false)}
      />
    </>
  );
}
