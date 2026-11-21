"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { useDispositivo } from "../hooks/use-dispositivo";
import { colores, espacios, familias, radios } from "@/styles";
import { textosComponentes } from "./componentes.textos";

export interface OpcionFiltro<T extends string> {
  valor: T;
  etiqueta: string;
  cantidad?: number;
}

export interface PropsFiltrosChips<T extends string> {
  etiqueta: string;
  opciones: readonly OpcionFiltro<T>[];
  valor: T;
  onCambiar: (valor: T) => void;
}

function textoOpcion<T extends string>(opcion: OpcionFiltro<T>): string {
  return opcion.cantidad === undefined
    ? opcion.etiqueta
    : textosComponentes.filtros.conCantidad(opcion.etiqueta, opcion.cantidad);
}

export function FiltrosChips<T extends string>({
  etiqueta,
  opciones,
  valor,
  onCambiar,
}: PropsFiltrosChips<T>) {
  const dispositivo = useDispositivo();
  const comoChips = dispositivo === "escritorio" || dispositivo === "escritorioAmplio";

  if (!comoChips) {
    return (
      <TextField
        select
        value={valor}
        onChange={(evento) => {
          const elegida = opciones.find((opcion) => opcion.valor === evento.target.value);
          if (elegida) onCambiar(elegida.valor);
        }}
        sx={{
          width: { movil: "100%", tablet: espacios.anchos.selectorFiltro },
          "& .MuiOutlinedInput-root": { minHeight: espacios.alturas.campoAdmin },
        }}
        slotProps={{ htmlInput: { "aria-label": etiqueta } }}
      >
        {opciones.map((opcion) => (
          <MenuItem key={opcion.valor} value={opcion.valor}>
            {textoOpcion(opcion)}
          </MenuItem>
        ))}
      </TextField>
    );
  }

  return (
    <Box role="group" aria-label={etiqueta} sx={{ display: "flex", gap: 0.75, flexWrap: "wrap" }}>
      {opciones.map((opcion) => {
        const activo = opcion.valor === valor;
        return (
          <ButtonBase
            key={opcion.valor}
            aria-pressed={activo}
            onClick={() => onCambiar(opcion.valor)}
            sx={{
              height: espacios.alturas.chipFiltro,
              px: 1.875,
              gap: 0.75,
              borderRadius: `${radios.chip}px`,
              fontFamily: familias.texto,
              fontSize: 13,
              whiteSpace: "nowrap",
              border: `1.5px solid ${activo ? colores.verdeHoja : colores.bordeCampo}`,
              backgroundColor: activo ? colores.activoSuave : colores.superficie,
              color: activo ? colores.verdeBosque : colores.textoMedio,
              fontWeight: activo ? 800 : 600,
              "&.Mui-focusVisible": { outline: `3px solid ${colores.verdeHoja}`, outlineOffset: 2 },
            }}
          >
            {opcion.etiqueta}
            {opcion.cantidad === undefined ? null : (
              <Box component="span" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 800 }}>
                {opcion.cantidad}
              </Box>
            )}
          </ButtonBase>
        );
      })}
    </Box>
  );
}
