"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { marcarEntregado } from "../../aplicacion/marcar-entregado";
import { obtenerMisEntregas } from "../../aplicacion/obtener-mis-entregas";
import { INTERVALO_SONDEO_MS, conEntregaMarcada, type MisEntregas } from "../../dominio/entrega";
import { textosEntregas } from "../entregas.textos";
import { repositorioMisEntregas } from "./repositorios";

const textos = textosEntregas.misEntregas;

export const claveMisEntregas = ["pedidos", "entregas", "mias"] as const;

export function claveMisEntregasPagina(pagina: number) {
  return [...claveMisEntregas, pagina] as const;
}

export function useMisEntregas(pagina = 1) {
  return useQuery({
    queryKey: claveMisEntregasPagina(pagina),
    queryFn: () => obtenerMisEntregas(repositorioMisEntregas, pagina),
    placeholderData: keepPreviousData,
    refetchInterval: INTERVALO_SONDEO_MS,
    refetchIntervalInBackground: false,
  });
}

export function useMarcarEntregado() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  return useMutation({
    mutationKey: ["pedidos", "entregas", "marcar-entregado"],
    mutationFn: (pedidoId: string) => marcarEntregado(repositorioMisEntregas, pedidoId),
    onMutate: async (pedidoId) => {
      await clienteConsultas.cancelQueries({ queryKey: claveMisEntregas });
      const anteriores = clienteConsultas.getQueriesData<MisEntregas>({
        queryKey: claveMisEntregas,
      });
      clienteConsultas.setQueriesData<MisEntregas>({ queryKey: claveMisEntregas }, (mias) =>
        mias ? conEntregaMarcada(mias, pedidoId) : mias,
      );
      return { anteriores };
    },
    onError: (_error, _pedidoId, contexto) => {
      for (const [clave, datos] of contexto?.anteriores ?? []) {
        clienteConsultas.setQueryData(clave, datos);
      }
      mostrar(textos.avisos.error);
    },
    onSuccess: (entrega) => mostrar(textos.avisos.entregado(entrega.codigo)),
    onSettled: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["pedidos"], refetchType: "none" });
      await clienteConsultas.invalidateQueries({ queryKey: claveMisEntregas });
    },
  });
}
