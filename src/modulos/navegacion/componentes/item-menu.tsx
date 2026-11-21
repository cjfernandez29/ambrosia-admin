"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { Lock } from "lucide-react";
import { Icono, InsigniaContador } from "@/shared/componentes";
import { useAvisos } from "@/shared/hooks";
import { colores, espacios, familias, radios } from "@/styles";
import { textosNavegacion } from "./navegacion.textos";
import type { SeccionNavegacion } from "./secciones-navegacion";

export type FormaItemMenu = "columna" | "fila";

export interface PropsItemMenu {
  seccion: SeccionNavegacion;
  activo: boolean;
  contador?: number | null;
  forma?: FormaItemMenu;
  alNavegar?: () => void;
}

export function ItemMenu({
  seccion,
  activo,
  contador = null,
  forma = "columna",
  alNavegar,
}: PropsItemMenu) {
  const mostrarAviso = useAvisos((estado) => estado.mostrar);
  const enFila = forma === "fila";
  const { bloqueada } = seccion;

  const estilo = {
    width: enFila ? "auto" : "100%",
    flexShrink: 0,
    minHeight: espacios.alturas.itemMenuAdmin,
    px: 1.5,
    gap: 1.25,
    justifyContent: "flex-start",
    borderRadius: `${radios.itemMenu}px`,
    color: bloqueada ? colores.textoSuave : colores.verdeBosque,
    backgroundColor: activo ? colores.activoSuave : "transparent",
    fontFamily: familias.texto,
    fontSize: 14,
    fontWeight: activo ? 800 : 700,
    textAlign: "left",
    whiteSpace: enFila ? "nowrap" : "normal",
    transition: "background-color .15s ease",
    "&:hover": { backgroundColor: activo ? colores.activoSuave : colores.suave },
    "&.Mui-focusVisible": { outline: `3px solid ${colores.verdeHoja}`, outlineOffset: 2 },
  } as const;

  const contenido = (
    <>
      <Icono icono={seccion.icono} color={activo ? "naranja" : "verdeTexto"} />
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
        {seccion.etiqueta}
      </Box>
      {bloqueada ? (
        <Icono icono={Lock} tamano={16} color="textoSuave" etiqueta={textosNavegacion.bloqueada} />
      ) : null}
      {seccion.claveContador && contador !== null ? (
        <InsigniaContador
          cantidad={contador}
          descripcion={textosNavegacion.contadores[seccion.claveContador]}
        />
      ) : null}
    </>
  );

  if (bloqueada) {
    return (
      <ButtonBase type="button" onClick={() => mostrarAviso(bloqueada)} focusRipple sx={estilo}>
        {contenido}
      </ButtonBase>
    );
  }

  return (
    <ButtonBase
      href={seccion.ruta}
      onClick={alNavegar}
      aria-current={activo ? "page" : undefined}
      focusRipple
      sx={estilo}
    >
      {contenido}
    </ButtonBase>
  );
}
