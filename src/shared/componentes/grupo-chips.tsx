"use client";

import Box from "@mui/material/Box";
import { useRef, type KeyboardEvent } from "react";
import { ChipOpcion } from "./chip-opcion";

export interface OpcionChip<T extends string> {
  valor: T;
  etiqueta: string;
  deshabilitado?: boolean;
}

interface PropsBase<T extends string> {
  opciones: readonly OpcionChip<T>[];
  etiqueta: string;
}

interface PropsUnico<T extends string> extends PropsBase<T> {
  multiple?: false;
  valor: T | null;
  onCambiar: (valor: T) => void;
}

interface PropsMultiple<T extends string> extends PropsBase<T> {
  multiple: true;
  valores: readonly T[];
  onCambiar: (valores: T[]) => void;
}

export type PropsGrupoChips<T extends string> = PropsUnico<T> | PropsMultiple<T>;

const TECLAS_SIGUIENTE = new Set(["ArrowRight", "ArrowDown"]);
const TECLAS_ANTERIOR = new Set(["ArrowLeft", "ArrowUp"]);

export function GrupoChips<T extends string>(props: PropsGrupoChips<T>) {
  const { opciones, etiqueta } = props;
  const referencias = useRef<(HTMLDivElement | null)[]>([]);

  const estaSeleccionado = (valor: T) =>
    props.multiple ? props.valores.includes(valor) : props.valor === valor;

  function alternar(valor: T) {
    if (props.multiple) {
      const nuevos = props.valores.includes(valor)
        ? props.valores.filter((actual) => actual !== valor)
        : [...props.valores, valor];
      props.onCambiar(nuevos);
    } else {
      props.onCambiar(valor);
    }
  }

  const habilitados = opciones
    .map((opcion, indice) => (opcion.deshabilitado ? -1 : indice))
    .filter((indice) => indice >= 0);
  const indiceSeleccionado = opciones.findIndex(
    (opcion) => !opcion.deshabilitado && estaSeleccionado(opcion.valor),
  );
  const indiceConFoco = indiceSeleccionado >= 0 ? indiceSeleccionado : (habilitados[0] ?? -1);

  function moverFoco(evento: KeyboardEvent<HTMLDivElement>, indice: number) {
    const paso = TECLAS_SIGUIENTE.has(evento.key) ? 1 : TECLAS_ANTERIOR.has(evento.key) ? -1 : 0;
    if (paso === 0 || habilitados.length === 0) return;
    evento.preventDefault();
    const posicion = habilitados.indexOf(indice);
    const siguiente = habilitados[(posicion + paso + habilitados.length) % habilitados.length];
    if (siguiente !== undefined) referencias.current[siguiente]?.focus();
  }

  return (
    <Box
      role={props.multiple ? "group" : "radiogroup"}
      aria-label={etiqueta}
      sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}
    >
      {opciones.map((opcion, indice) => (
        <ChipOpcion
          key={opcion.valor}
          ref={(elemento) => {
            referencias.current[indice] = elemento;
          }}
          etiqueta={opcion.etiqueta}
          seleccionado={estaSeleccionado(opcion.valor)}
          deshabilitado={opcion.deshabilitado}
          rol={props.multiple ? "checkbox" : "radio"}
          tabIndex={props.multiple || indice === indiceConFoco ? 0 : -1}
          onClick={() => alternar(opcion.valor)}
          onKeyDown={props.multiple ? undefined : (evento) => moverFoco(evento, indice)}
        />
      ))}
    </Box>
  );
}
