"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listarPagosConfirmados } from "../../aplicacion/listar-pagos-confirmados";
import { listarPagosPendientes } from "../../aplicacion/listar-pagos-pendientes";
import { obtenerCapturaPago } from "../../aplicacion/obtener-captura-pago";
import { INTERVALO_SONDEO_MS, type FiltroPagosConfirmados } from "../../dominio/pago";
import { clavesPagos } from "./claves-consulta";
import { repositorioPagos } from "./repositorio";

const CAPTURA_VIGENTE_MS = 10 * 60_000;

export function usePagosPendientes(pagina: number) {
  return useQuery({
    queryKey: clavesPagos.pendientes(pagina),
    queryFn: () => listarPagosPendientes(repositorioPagos, pagina),
    placeholderData: keepPreviousData,
    refetchInterval: INTERVALO_SONDEO_MS,
    refetchIntervalInBackground: false,
  });
}

export function useCapturaPago(pedidoId: string | null) {
  return useQuery({
    queryKey: clavesPagos.captura(pedidoId ?? ""),
    queryFn: () => obtenerCapturaPago(repositorioPagos, pedidoId),
    enabled: pedidoId !== null,
    staleTime: CAPTURA_VIGENTE_MS,
    retry: false,
  });
}

export function usePagosConfirmados(filtro: FiltroPagosConfirmados) {
  return useQuery({
    queryKey: clavesPagos.confirmados(filtro),
    queryFn: () => listarPagosConfirmados(repositorioPagos, filtro),
    placeholderData: keepPreviousData,
  });
}
