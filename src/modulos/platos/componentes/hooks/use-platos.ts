"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listarPlatos } from "../../aplicacion/listar-platos";
import { obtenerPlato } from "../../aplicacion/obtener-plato";
import type { FiltroPlatos } from "../../dominio/plato";
import { clavesPlatos } from "./claves-consulta";
import { repositorioPlatos } from "./repositorio";

export function usePlatos(filtro: FiltroPlatos) {
  return useQuery({
    queryKey: clavesPlatos.lista(filtro),
    queryFn: () => listarPlatos(repositorioPlatos, filtro),
    placeholderData: keepPreviousData,
  });
}

export function usePlatosDelCatalogo(filtro: Omit<FiltroPlatos, "pagina" | "tamano">) {
  return usePlatos({ ...filtro, pagina: 1, tamano: 50 });
}

export function usePlato(id: string | null) {
  return useQuery({
    queryKey: clavesPlatos.detalle(id ?? ""),
    queryFn: () => obtenerPlato(repositorioPlatos, id ?? ""),
    enabled: id !== null,
  });
}
