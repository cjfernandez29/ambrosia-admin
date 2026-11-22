"use client";

import { useQuery } from "@tanstack/react-query";
import { listarPedidosCocina } from "../../aplicacion/listar-pedidos-cocina";
import { obtenerEtiqueta } from "../../aplicacion/obtener-etiqueta";
import { INTERVALO_SONDEO_MS } from "../../dominio/pedido-cocina";
import { clavesCocina } from "./claves-consulta";
import { repositorioCocina } from "./repositorio";

export function usePedidosCocina() {
  return useQuery({
    queryKey: clavesCocina.pedidos,
    queryFn: () => listarPedidosCocina(repositorioCocina),
    refetchInterval: INTERVALO_SONDEO_MS,
    refetchIntervalInBackground: false,
  });
}

export function useEtiqueta(id: string | null) {
  return useQuery({
    queryKey: clavesCocina.etiqueta(id ?? ""),
    queryFn: () => obtenerEtiqueta(repositorioCocina, id),
    enabled: id !== null,
    retry: false,
  });
}
