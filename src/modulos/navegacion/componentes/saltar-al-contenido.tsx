"use client";

import Link from "@mui/material/Link";
import type { MouseEvent } from "react";
import { ID_CONTENIDO } from "@/shared/componentes";
import { colores, radios } from "@/styles";
import { textosNavegacion } from "./navegacion.textos";

function enfocarContenido(evento: MouseEvent<HTMLAnchorElement>) {
  const contenido = document.getElementById(ID_CONTENIDO);
  if (!contenido) return;
  evento.preventDefault();
  contenido.focus();
  contenido.scrollIntoView?.({ block: "start" });
}

export function SaltarAlContenido() {
  return (
    <Link
      href={`#${ID_CONTENIDO}`}
      onClick={enfocarContenido}
      underline="none"
      sx={{
        position: "fixed",
        top: 8,
        left: 8,
        zIndex: (tema) => tema.zIndex.tooltip,
        px: 2,
        py: 1.25,
        borderRadius: `${radios.boton}px`,
        backgroundColor: colores.verdeBosque,
        color: colores.blanco,
        fontWeight: 800,
        transform: "translateY(-200%)",
        "&:focus, &:focus-visible": { transform: "none" },
      }}
    >
      {textosNavegacion.saltarAlContenido}
    </Link>
  );
}
