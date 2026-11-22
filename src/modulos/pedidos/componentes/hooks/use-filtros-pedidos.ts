"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
  aParametrosFiltro,
  analizarFiltrosPedidos,
  type FiltroPedidos,
} from "../../dominio/pedido";

export function useFiltrosPedidos() {
  const parametros = useSearchParams();
  const router = useRouter();
  const ruta = usePathname();

  const filtro = useMemo(
    () =>
      analizarFiltrosPedidos({
        estado: parametros?.get("estado"),
        q: parametros?.get("q"),
        pagina: parametros?.get("pagina"),
      }),
    [parametros],
  );

  const cambiar = useCallback(
    (cambio: Partial<FiltroPedidos>) => {
      const siguiente = analizarFiltrosPedidos(
        Object.fromEntries(aParametrosFiltro({ ...filtro, ...cambio }).entries()),
      );
      const consulta = aParametrosFiltro(siguiente).toString();
      router.replace(consulta ? `${ruta}?${consulta}` : ruta);
    },
    [filtro, router, ruta],
  );

  return { filtro, cambiar };
}
