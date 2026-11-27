"use client";

import { matchMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { obtenerContadores } from "../../aplicacion/obtener-contadores";
import { INTERVALO_SONDEO_MS, type Contadores } from "../../dominio/dashboard";
import { clavesDashboard, PREFIJO_MUTACIONES_PEDIDOS } from "./claves-consulta";
import { repositorioDashboard } from "./repositorio";

export function useContadoresMenu(): Contadores | null {
  const clienteConsultas = useQueryClient();

  const consulta = useQuery({
    queryKey: clavesDashboard.contadores,
    queryFn: () => obtenerContadores(repositorioDashboard),
    refetchInterval: () =>
      (clienteConsultas.getQueryCache().find({ queryKey: clavesDashboard.resumen, exact: true })
        ?.getObserversCount() ?? 0) > 0
        ? false
        : INTERVALO_SONDEO_MS,
    refetchIntervalInBackground: false,
  });

  useEffect(
    () =>
      clienteConsultas.getMutationCache().subscribe((evento) => {
        if (evento.type !== "updated") return;
        const terminada = evento.action.type === "success" || evento.action.type === "error";
        if (!terminada) return;
        if (!matchMutation({ mutationKey: PREFIJO_MUTACIONES_PEDIDOS }, evento.mutation)) return;
        void clienteConsultas.invalidateQueries({ queryKey: clavesDashboard.contadores });
      }),
    [clienteConsultas],
  );

  return consulta.data ?? null;
}
