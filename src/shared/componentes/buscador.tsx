"use client";

import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import { Search, X } from "lucide-react";
import { espacios } from "@/styles";
import { textosComponentes } from "./componentes.textos";
import { Icono } from "./icono";

export const LONGITUD_MAXIMA_BUSQUEDA = 80;

export interface PropsBuscador {
  etiqueta: string;
  marcador?: string;
  valor: string;
  onCambiar: (valor: string) => void;
}

export function Buscador({ etiqueta, marcador, valor, onCambiar }: PropsBuscador) {
  return (
    <TextField
      type="search"
      value={valor}
      placeholder={marcador}
      onChange={(evento) => onCambiar(evento.target.value.slice(0, LONGITUD_MAXIMA_BUSQUEDA))}
      sx={{
        width: { movil: "100%", tablet: espacios.anchos.buscador },
        flexShrink: 0,
        "& .MuiOutlinedInput-root": { minHeight: espacios.alturas.campoAdmin },
      }}
      slotProps={{
        htmlInput: { "aria-label": etiqueta, maxLength: LONGITUD_MAXIMA_BUSQUEDA },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <Icono icono={Search} tamano={18} color="textoSuave" />
            </InputAdornment>
          ),
          endAdornment: valor ? (
            <InputAdornment position="end">
              <IconButton
                aria-label={textosComponentes.buscador.limpiar}
                onClick={() => onCambiar("")}
                edge="end"
              >
                <Icono icono={X} tamano={18} />
              </IconButton>
            </InputAdornment>
          ) : null,
        },
      }}
    />
  );
}
