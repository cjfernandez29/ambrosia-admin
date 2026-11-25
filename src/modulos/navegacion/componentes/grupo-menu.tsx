"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Collapse from "@mui/material/Collapse";
import { ChevronDown } from "lucide-react";
import { useId } from "react";
import { Icono, InsigniaContador } from "@/shared/componentes";
import { colores, espacios, familias, radios } from "@/styles";
import { ItemMenu } from "./item-menu";
import { textosNavegacion } from "./navegacion.textos";
import type {
  ContadoresMenu,
  GrupoNavegacion,
  IdSeccion,
  SeccionNavegacion,
} from "./secciones-navegacion";

export interface PropsGrupoMenu {
  grupo: GrupoNavegacion;
  abierto: boolean;
  seccionActiva: IdSeccion | null;
  contadores: ContadoresMenu | null;
  alAlternar: () => void;
  alNavegar?: () => void;
}

function contadorDe(seccion: SeccionNavegacion, contadores: ContadoresMenu | null): number | null {
  return seccion.claveContador && contadores ? (contadores[seccion.claveContador] ?? null) : null;
}

export function GrupoMenu({
  grupo,
  abierto,
  seccionActiva,
  contadores,
  alAlternar,
  alNavegar,
}: PropsGrupoMenu) {
  const idContenido = useId();
  const contieneActiva = grupo.secciones.some(({ id }) => id === seccionActiva);
  const totalGrupo = grupo.secciones.reduce(
    (suma, seccion) => suma + (contadorDe(seccion, contadores) ?? 0),
    0,
  );

  return (
    <Box component="li" sx={{ flexShrink: 0 }}>
      <ButtonBase
        type="button"
        aria-expanded={abierto}
        aria-controls={abierto ? idContenido : undefined}
        onClick={alAlternar}
        focusRipple
        sx={{
          width: "100%",
          minHeight: espacios.alturas.itemMenuAdmin,
          px: 1.5,
          gap: 1.25,
          justifyContent: "flex-start",
          borderRadius: `${radios.itemMenu}px`,
          color: colores.verdeBosque,
          fontFamily: familias.texto,
          fontSize: 14,
          fontWeight: contieneActiva ? 800 : 700,
          textAlign: "left",
          transition: "background-color .15s ease",
          "&:hover": { backgroundColor: colores.suave },
          "&.Mui-focusVisible": { outline: `3px solid ${colores.verdeHoja}`, outlineOffset: 2 },
        }}
      >
        <Icono icono={grupo.icono} color={contieneActiva ? "naranja" : "verdeTexto"} />
        <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
          {grupo.etiqueta}
        </Box>
        {!abierto && totalGrupo > 0 ? (
          <InsigniaContador cantidad={totalGrupo} descripcion={textosNavegacion.avisosDelGrupo} />
        ) : null}
        <Box
          component="span"
          sx={{
            display: "inline-flex",
            transition: "transform .2s ease",
            transform: abierto ? "rotate(180deg)" : "none",
          }}
        >
          <Icono icono={ChevronDown} tamano={16} color="textoSuave" />
        </Box>
      </ButtonBase>
      <Collapse in={abierto} timeout="auto" unmountOnExit>
        <Box
          component="ul"
          id={idContenido}
          aria-label={grupo.etiqueta}
          sx={{
            listStyle: "none",
            m: 0,
            mt: 0.5,
            p: 0,
            pl: 1.5,
            display: "flex",
            flexDirection: "column",
            gap: 0.5,
          }}
        >
          {grupo.secciones.map((seccion) => (
            <Box component="li" key={seccion.id} sx={{ flexShrink: 0 }}>
              <ItemMenu
                seccion={seccion}
                activo={seccion.id === seccionActiva}
                contador={contadorDe(seccion, contadores)}
                alNavegar={alNavegar}
              />
            </Box>
          ))}
        </Box>
      </Collapse>
    </Box>
  );
}
