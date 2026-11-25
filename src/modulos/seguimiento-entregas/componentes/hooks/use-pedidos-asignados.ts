"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listarPedidosAsignados } from "../../aplicacion/listar-pedidos-asignados";
import { INTERVALO_SONDEO_MS, type FiltroPedidosAsignados } from "../../dominio/pedido-asignado";
import { repositorioPedidosAsignados } from "./repositorios";

export function clavePedidosAsignados(filtro: FiltroPedidosAsignados) {
  return ["pedidos", "asignados", filtro.repartidorId ?? "todos"] as const;
}

export function usePedidosAsignados(filtro: FiltroPedidosAsignados) {
  return useQuery({
    queryKey: clavePedidosAsignados(filtro),
    queryFn: () => listarPedidosAsignados(repositorioPedidosAsignados, filtro),
    placeholderData: keepPreviousData,
    refetchInterval: INTERVALO_SONDEO_MS,
    refetchIntervalInBackground: false,
  });
}
