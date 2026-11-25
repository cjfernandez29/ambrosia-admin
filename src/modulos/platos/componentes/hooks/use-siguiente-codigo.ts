"use client";

import { useQuery } from "@tanstack/react-query";
import { obtenerSiguienteCodigo } from "../../aplicacion/obtener-siguiente-codigo";
import { clavesPlatos } from "./claves-consulta";
import { repositorioPlatos } from "./repositorio";

export function useSiguienteCodigo(activo: boolean) {
  return useQuery({
    queryKey: clavesPlatos.siguienteCodigo,
    queryFn: () => obtenerSiguienteCodigo(repositorioPlatos),
    enabled: activo,
  });
}
