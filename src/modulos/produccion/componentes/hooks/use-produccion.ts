"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { obtenerProduccion } from "../../aplicacion/obtener-produccion";
import type { FiltroProduccion } from "../../dominio/produccion";
import { repositorioProduccion } from "./repositorio";

export function useProduccion(filtro: FiltroProduccion) {
  return useQuery({
    queryKey: ["pedidos", "produccion", filtro],
    queryFn: () => obtenerProduccion(repositorioProduccion, filtro),
    placeholderData: keepPreviousData,
  });
}
