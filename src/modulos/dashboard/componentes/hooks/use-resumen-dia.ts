"use client";

import { useQuery } from "@tanstack/react-query";
import { obtenerResumenDia } from "../../aplicacion/obtener-resumen-dia";
import { INTERVALO_SONDEO_MS } from "../../dominio/dashboard";
import { repositorioDashboard } from "./repositorio";

export function useResumenDia() {
  return useQuery({
    queryKey: ["pedidos", "dashboard"],
    queryFn: () => obtenerResumenDia(repositorioDashboard),
    refetchInterval: INTERVALO_SONDEO_MS,
    refetchIntervalInBackground: false,
  });
}
