"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useValorDiferido } from "@/shared/hooks";
import { previsualizarPlato } from "../../aplicacion/previsualizar-plato";
import { ESPERA_PREVIA_MS, esquemaDatosPrevia, type DatosPrevia } from "../../dominio/plato";
import { clavesPlatos } from "./claves-consulta";
import { repositorioPlatos } from "./repositorio";

export function usePreviaPlato(datos: unknown) {
  const diferidos = useValorDiferido(JSON.stringify(datos), ESPERA_PREVIA_MS);
  const analizados = esquemaDatosPrevia.safeParse(JSON.parse(diferidos));
  const validos: DatosPrevia | null = analizados.success ? analizados.data : null;

  return useQuery({
    queryKey: clavesPlatos.previa(validos),
    queryFn: () => previsualizarPlato(repositorioPlatos, validos),
    enabled: validos !== null,
    placeholderData: keepPreviousData,
  });
}
