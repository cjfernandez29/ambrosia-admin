"use client";

import { useQuery } from "@tanstack/react-query";
import { obtenerContadores } from "../../aplicacion/obtener-contadores";
import { INTERVALO_SONDEO_MS, type Contadores } from "../../dominio/dashboard";
import { repositorioDashboard } from "./repositorio";

export function useContadoresMenu(): Contadores | null {
  const consulta = useQuery({
    queryKey: ["pedidos", "contadores-menu"],
    queryFn: () => obtenerContadores(repositorioDashboard),
    refetchInterval: INTERVALO_SONDEO_MS,
    refetchIntervalInBackground: false,
  });
  return consulta.data ?? null;
}
