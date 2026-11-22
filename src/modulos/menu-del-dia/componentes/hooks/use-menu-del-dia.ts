"use client";

import { useQuery } from "@tanstack/react-query";
import { obtenerMenuDelDia } from "../../aplicacion/obtener-menu-del-dia";
import { clavesMenuDelDia } from "./claves-consulta";
import { repositorioMenuDelDia } from "./repositorio";

export function useMenuDelDia() {
  return useQuery({
    queryKey: clavesMenuDelDia.hoy,
    queryFn: () => obtenerMenuDelDia(repositorioMenuDelDia),
  });
}
