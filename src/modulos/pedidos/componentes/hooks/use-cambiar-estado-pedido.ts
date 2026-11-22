"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { cambiarEstadoPedido } from "../../aplicacion/cambiar-estado-pedido";
import type { PedidoAdmin } from "../../dominio/pedido";
import { textosPedidos } from "../pedidos.textos";
import { clavesPedidos } from "./claves-consulta";
import { repositorioPedidos } from "./repositorio";

export function useCambiarEstadoPedido(pedido: PedidoAdmin) {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  return useMutation({
    mutationFn: (destino: unknown) => cambiarEstadoPedido(repositorioPedidos, pedido, destino),
    onSuccess: (actualizado) => {
      clienteConsultas.setQueryData(clavesPedidos.detalle(actualizado.id), actualizado);
      void clienteConsultas.invalidateQueries({ queryKey: clavesPedidos.todos });
      mostrar(
        textosPedidos.detalle.avisoCambio(
          actualizado.codigo,
          textosPedidos.estados[actualizado.estado],
        ),
      );
    },
  });
}
