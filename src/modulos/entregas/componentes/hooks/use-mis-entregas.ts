"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { marcarEntregado } from "../../aplicacion/marcar-entregado";
import { obtenerMisEntregas } from "../../aplicacion/obtener-mis-entregas";
import { INTERVALO_SONDEO_MS } from "../../dominio/entrega";
import { textosEntregas } from "../entregas.textos";
import { repositorioMisEntregas } from "./repositorios";

const textos = textosEntregas.misEntregas;

export const claveMisEntregas = ["pedidos", "entregas", "mias"] as const;

export function useMisEntregas() {
  return useQuery({
    queryKey: claveMisEntregas,
    queryFn: () => obtenerMisEntregas(repositorioMisEntregas),
    refetchInterval: INTERVALO_SONDEO_MS,
    refetchIntervalInBackground: false,
  });
}

export function useMarcarEntregado() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  function refrescar() {
    void clienteConsultas.invalidateQueries({ queryKey: ["pedidos"] });
  }

  return useMutation({
    mutationFn: (pedidoId: string) => marcarEntregado(repositorioMisEntregas, pedidoId),
    onSuccess: (entrega) => {
      refrescar();
      mostrar(textos.avisos.entregado(entrega.codigo));
    },
    onError: () => {
      refrescar();
      mostrar(textos.avisos.error);
    },
  });
}
