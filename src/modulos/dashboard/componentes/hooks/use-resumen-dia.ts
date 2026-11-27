"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { obtenerResumenDia } from "../../aplicacion/obtener-resumen-dia";
import { INTERVALO_SONDEO_MS } from "../../dominio/dashboard";
import { clavesDashboard } from "./claves-consulta";
import { repositorioDashboard } from "./repositorio";

export function useResumenDia() {
  const clienteConsultas = useQueryClient();
  return useQuery({
    queryKey: clavesDashboard.resumen,
    queryFn: async () => {
      const resumen = await obtenerResumenDia(repositorioDashboard);
      clienteConsultas.setQueryData(clavesDashboard.contadores, resumen.contadores);
      return resumen;
    },
    refetchInterval: INTERVALO_SONDEO_MS,
    refetchIntervalInBackground: false,
  });
}
