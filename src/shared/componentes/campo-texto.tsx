"use client";

import Box from "@mui/material/Box";
import TextField, { type TextFieldProps } from "@mui/material/TextField";
import { useState, type ChangeEvent } from "react";

export type PropsCampoTexto = Omit<TextFieldProps, "variant"> & {
  contador?: boolean;
  longitudMaxima?: number;
};

export function CampoTexto({
  contador = false,
  longitudMaxima,
  helperText,
  onChange,
  value,
  defaultValue,
  slotProps,
  ...resto
}: PropsCampoTexto) {
  const [largoNoControlado, setLargoNoControlado] = useState(
    typeof defaultValue === "string" ? defaultValue.length : 0,
  );
  const largo = typeof value === "string" ? value.length : largoNoControlado;
  const mostrarContador = contador && longitudMaxima !== undefined;

  function alCambiar(evento: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setLargoNoControlado(evento.target.value.length);
    onChange?.(evento);
  }

  const ayuda =
    mostrarContador || helperText ? (
      <Box component="span" sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
        <span>{helperText}</span>
        {mostrarContador ? (
          <Box component="span" sx={{ fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>
            {`${largo}/${longitudMaxima}`}
          </Box>
        ) : null}
      </Box>
    ) : undefined;

  const htmlInputPrevio =
    slotProps && typeof slotProps.htmlInput === "object" ? slotProps.htmlInput : undefined;

  return (
    <TextField
      {...resto}
      variant="outlined"
      value={value}
      defaultValue={defaultValue}
      onChange={alCambiar}
      helperText={ayuda}
      slotProps={{
        ...slotProps,
        htmlInput: { ...htmlInputPrevio, maxLength: longitudMaxima },
      }}
    />
  );
}
