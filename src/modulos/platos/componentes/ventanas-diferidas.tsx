"use client";

import dynamic from "next/dynamic";
import { useMontadaAlAbrir } from "@/shared/hooks";
import type { PropsVentanaCrearCategoria } from "./ventana-crear-categoria";
import type { PropsVentanaDetallePlato } from "./ventana-detalle-plato";

const VentanaDetallePlatoPerezosa = dynamic(() =>
  import("./ventana-detalle-plato").then((modulo) => modulo.VentanaDetallePlato),
);

const VentanaCrearCategoriaPerezosa = dynamic(() =>
  import("./ventana-crear-categoria").then((modulo) => modulo.VentanaCrearCategoria),
);

export const FormularioPlatoDiferido = dynamic(() =>
  import("./formulario-plato").then((modulo) => modulo.FormularioPlato),
);

export function VentanaDetallePlatoDiferida(props: PropsVentanaDetallePlato) {
  const montada = useMontadaAlAbrir(props.platoId !== null);
  return montada ? <VentanaDetallePlatoPerezosa {...props} /> : null;
}

export function VentanaCrearCategoriaDiferida(props: PropsVentanaCrearCategoria) {
  const montada = useMontadaAlAbrir(props.abierta);
  return montada ? <VentanaCrearCategoriaPerezosa {...props} /> : null;
}
