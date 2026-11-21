"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { useDispositivo } from "../hooks/use-dispositivo";
import { SALTO_PAGINAS, calcularPaginacion } from "../utils/pagination";
import { colores, espacios, familias, radios } from "@/styles";
import { textosComponentes } from "./componentes.textos";
import { Icono } from "./icono";

const textos = textosComponentes.paginacion;

export interface PropsPaginacion {
  total: number;
  porPagina: number;
  pagina: number;
  unidad: string;
  onCambiar: (pagina: number) => void;
}

function BotonPagina({
  activo = false,
  deshabilitado = false,
  etiqueta,
  onClick,
  children,
}: {
  activo?: boolean;
  deshabilitado?: boolean;
  etiqueta: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <ButtonBase
      aria-label={etiqueta}
      aria-current={activo ? "page" : undefined}
      disabled={deshabilitado}
      onClick={onClick}
      sx={{
        minWidth: espacios.alturas.botonPagina + 2,
        height: espacios.alturas.botonPagina,
        px: 1.25,
        gap: 0.5,
        borderRadius: `${radios.chip}px`,
        fontFamily: familias.texto,
        fontSize: 13,
        fontWeight: activo ? 800 : 600,
        fontVariantNumeric: "tabular-nums",
        border: `1.5px solid ${activo ? colores.verdeHoja : colores.bordeCampo}`,
        backgroundColor: activo ? colores.activoSuave : colores.superficie,
        color: colores.verdeBosque,
        "&.Mui-disabled": { opacity: 0.4 },
        "&.Mui-focusVisible": { outline: `3px solid ${colores.verdeHoja}`, outlineOffset: 2 },
      }}
    >
      {children}
    </ButtonBase>
  );
}

export function Paginacion({ total, porPagina, pagina, unidad, onCambiar }: PropsPaginacion) {
  const datos = calcularPaginacion(total, porPagina, pagina);
  const compacta = useDispositivo() === "movil";
  if (datos.total === 0) return null;

  return (
    <Box
      component="nav"
      aria-label={textos.etiqueta}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        flexWrap: "wrap",
        justifyContent: compacta ? "center" : "flex-end",
      }}
    >
      {compacta ? null : (
        <Typography variant="etiqueta" component="p" sx={{ flex: 1, color: colores.textoSuave }}>
          {textos.resumen(datos.desde, datos.hasta, datos.total, unidad)}
        </Typography>
      )}
      <BotonPagina
        etiqueta={textos.paginaAnterior}
        deshabilitado={!datos.hayAnterior}
        onClick={() => onCambiar(datos.pagina - 1)}
      >
        <Icono icono={ChevronLeft} tamano={16} />
        {compacta ? null : textos.anterior}
      </BotonPagina>
      {datos.elementos.map((elemento, indice) =>
        elemento === SALTO_PAGINAS ? (
          <Box
            key={`salto-${indice}`}
            component="span"
            aria-hidden
            sx={{ color: colores.textoSuave, px: 0.25 }}
          >
            {textos.salto}
          </Box>
        ) : (
          <BotonPagina
            key={elemento}
            etiqueta={textos.pagina(elemento)}
            activo={elemento === datos.pagina}
            onClick={() => onCambiar(elemento)}
          >
            {elemento}
          </BotonPagina>
        ),
      )}
      <BotonPagina
        etiqueta={textos.paginaSiguiente}
        deshabilitado={!datos.haySiguiente}
        onClick={() => onCambiar(datos.pagina + 1)}
      >
        {compacta ? null : textos.siguiente}
        <Icono icono={ChevronRight} tamano={16} />
      </BotonPagina>
    </Box>
  );
}
