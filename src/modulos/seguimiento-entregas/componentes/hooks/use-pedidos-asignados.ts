"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listarPedidosAsignados } from "../../aplicacion/listar-pedidos-asignados";
import { INTERVALO_SONDEO_MS, type FiltroPedidosAsignados } from "../../dominio/pedido-asignado";
import { repositorioPedidosAsignados } from "./repositorios";

export function clavePedidosAsignados(filtro: FiltroPedidosAsignados, pagina: number) {
  return ["pedidos", "asignados", filtro.repartidorId ?? "todos", pagina] as const;
}

export function usePedidosAsignados(filtro: FiltroPedidosAsignados, pagina: number) {
  return useQuery({
    queryKey: clavePedidosAsignados(filtro, pagina),
    queryFn: () => listarPedidosAsignados(repositorioPedidosAsignados, filtro, pagina),
    placeholderData: keepPreviousData,
    refetchInterval: INTERVALO_SONDEO_MS,
    refetchIntervalInBackground: false,
  });
}
