"use client";

import { useQuery } from "@tanstack/react-query";
import { obtenerConfiguracion } from "../../aplicacion/obtener-configuracion";
import { clavesConfiguracion } from "./claves-consulta";
import { repositorioConfiguracion } from "./repositorio";

export function useConfiguracion() {
  return useQuery({
    queryKey: clavesConfiguracion.todo,
    queryFn: () => obtenerConfiguracion(repositorioConfiguracion),
  });
}
