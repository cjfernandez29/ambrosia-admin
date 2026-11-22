"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listarPedidos } from "../../aplicacion/listar-pedidos";
import { obtenerContadoresPorEtapa } from "../../aplicacion/obtener-contadores-por-etapa";
import { obtenerPedido } from "../../aplicacion/obtener-pedido";
import type { FiltroPedidos } from "../../dominio/pedido";
import { clavesPedidos } from "./claves-consulta";
import { repositorioPedidos } from "./repositorio";

export function usePedidos(filtro: FiltroPedidos) {
  return useQuery({
    queryKey: clavesPedidos.lista(filtro),
    queryFn: () => listarPedidos(repositorioPedidos, filtro),
    placeholderData: keepPreviousData,
  });
}

export function usePedido(id: string) {
  return useQuery({
    queryKey: clavesPedidos.detalle(id),
    queryFn: () => obtenerPedido(repositorioPedidos, id),
    retry: false,
  });
}

export function useContadoresPorEtapa() {
  return useQuery({
    queryKey: clavesPedidos.contadores,
    queryFn: () => obtenerContadoresPorEtapa(repositorioPedidos),
  });
}
