"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { confirmarPago } from "../../aplicacion/confirmar-pago";
import { rechazarPago } from "../../aplicacion/rechazar-pago";
import { textosPagos } from "../pagos.textos";
import { repositorioPagos } from "./repositorio";

export function useResolverPago() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  function refrescar() {
    void clienteConsultas.invalidateQueries({ queryKey: ["pedidos"] });
  }

  const confirmar = useMutation({
    mutationFn: (pedidoId: string) => confirmarPago(repositorioPagos, pedidoId),
    onSuccess: (pago) => {
      refrescar();
      mostrar(textosPagos.avisos.confirmado(pago.codigo));
    },
    onError: () => {
      refrescar();
      mostrar(textosPagos.avisos.error);
    },
  });

  const rechazar = useMutation({
    mutationFn: ({ pedidoId, motivo }: { pedidoId: string; motivo?: string }) =>
      rechazarPago(repositorioPagos, pedidoId, motivo),
    onSuccess: () => {
      refrescar();
      mostrar(textosPagos.avisos.rechazado);
    },
    onError: () => {
      refrescar();
      mostrar(textosPagos.avisos.error);
    },
  });

  return { confirmar, rechazar };
}
