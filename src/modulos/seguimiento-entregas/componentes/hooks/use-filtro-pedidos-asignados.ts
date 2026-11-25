"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
  aParametrosFiltroAsignados,
  analizarFiltroPedidosAsignados,
  type FiltroPedidosAsignados,
} from "../../dominio/pedido-asignado";

export function useFiltroPedidosAsignados() {
  const parametros = useSearchParams();
  const router = useRouter();
  const ruta = usePathname();

  const filtro = useMemo(
    () => analizarFiltroPedidosAsignados({ repartidor: parametros?.get("repartidor") }),
    [parametros],
  );

  const cambiar = useCallback(
    (siguiente: FiltroPedidosAsignados) => {
      const consulta = aParametrosFiltroAsignados(siguiente).toString();
      router.replace(consulta ? `${ruta}?${consulta}` : ruta);
    },
    [router, ruta],
  );

  return { filtro, cambiar };
}
