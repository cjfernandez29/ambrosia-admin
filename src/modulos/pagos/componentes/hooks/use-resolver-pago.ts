"use client";

import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import type { Pagina } from "@/shared/utils/pagination";
import { confirmarPago } from "../../aplicacion/confirmar-pago";
import { rechazarPago } from "../../aplicacion/rechazar-pago";
import type { PagoPendiente } from "../../dominio/pago";
import { textosPagos } from "../pagos.textos";
import { clavesPagos } from "./claves-consulta";
import { repositorioPagos } from "./repositorio";

type Instantanea = [QueryKey, Pagina<PagoPendiente> | undefined][];

interface ContextoOptimista {
  anteriores: Instantanea;
}

export function useResolverPago() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  async function quitarDeLaLista(pedidoId: string): Promise<ContextoOptimista> {
    await clienteConsultas.cancelQueries({ queryKey: clavesPagos.todosLosPendientes });
    const anteriores = clienteConsultas.getQueriesData<Pagina<PagoPendiente>>({
      queryKey: clavesPagos.todosLosPendientes,
    });
    clienteConsultas.setQueriesData<Pagina<PagoPendiente>>(
      { queryKey: clavesPagos.todosLosPendientes },
      (pagina) => {
        if (!pagina) return pagina;
        const items = pagina.items.filter((pago) => pago.pedidoId !== pedidoId);
        if (items.length === pagina.items.length) return pagina;
        return { ...pagina, items, total: Math.max(0, pagina.total - 1) };
      },
    );
    return { anteriores };
  }

  function revertir(contexto: ContextoOptimista | undefined) {
    for (const [clave, datos] of contexto?.anteriores ?? []) {
      clienteConsultas.setQueryData(clave, datos);
    }
    mostrar(textosPagos.avisos.error);
  }

  function sincronizar() {
    void clienteConsultas.invalidateQueries({ queryKey: ["pedidos"], refetchType: "none" });
    void clienteConsultas.invalidateQueries({ queryKey: clavesPagos.todos });
  }

  const confirmar = useMutation({
    mutationKey: ["pedidos", "pagos", "confirmar"],
    mutationFn: (pedidoId: string) => confirmarPago(repositorioPagos, pedidoId),
    onMutate: (pedidoId) => quitarDeLaLista(pedidoId),
    onError: (_error, _pedidoId, contexto) => revertir(contexto),
    onSuccess: (pago) => mostrar(textosPagos.avisos.confirmado(pago.codigo)),
    onSettled: sincronizar,
  });

  const rechazar = useMutation({
    mutationKey: ["pedidos", "pagos", "rechazar"],
    mutationFn: ({ pedidoId, motivo }: { pedidoId: string; motivo?: string }) =>
      rechazarPago(repositorioPagos, pedidoId, motivo),
    onMutate: ({ pedidoId }) => quitarDeLaLista(pedidoId),
    onError: (_error, _variables, contexto) => revertir(contexto),
    onSuccess: () => mostrar(textosPagos.avisos.rechazado),
    onSettled: sincronizar,
  });

  return { confirmar, rechazar };
}
