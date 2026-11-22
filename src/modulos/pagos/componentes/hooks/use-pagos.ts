"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listarPagosConfirmados } from "../../aplicacion/listar-pagos-confirmados";
import { listarPagosPendientes } from "../../aplicacion/listar-pagos-pendientes";
import { INTERVALO_SONDEO_MS, type FiltroPagosConfirmados } from "../../dominio/pago";
import { clavesPagos } from "./claves-consulta";
import { repositorioPagos } from "./repositorio";

export function usePagosPendientes() {
  return useQuery({
    queryKey: clavesPagos.pendientes,
    queryFn: () => listarPagosPendientes(repositorioPagos),
    refetchInterval: INTERVALO_SONDEO_MS,
    refetchIntervalInBackground: false,
  });
}

export function usePagosConfirmados(filtro: FiltroPagosConfirmados) {
  return useQuery({
    queryKey: clavesPagos.confirmados(filtro),
    queryFn: () => listarPagosConfirmados(repositorioPagos, filtro),
    placeholderData: keepPreviousData,
  });
}
