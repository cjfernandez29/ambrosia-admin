"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { empezarPedido } from "../../aplicacion/empezar-pedido";
import { marcarPedidoListo } from "../../aplicacion/marcar-pedido-listo";
import type { AccionCocina, PedidoCocina } from "../../dominio/pedido-cocina";
import { textosCocina } from "../cocina.textos";
import { repositorioCocina } from "./repositorio";

export function useAccionesCocina() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  function refrescar() {
    void clienteConsultas.invalidateQueries({ queryKey: ["pedidos"] });
  }

  const empezar = useMutation({
    mutationFn: (id: string) => empezarPedido(repositorioCocina, id),
    onSuccess: (pedido) => {
      refrescar();
      mostrar(textosCocina.avisos.empezado(pedido.codigo));
    },
    onError: () => {
      refrescar();
      mostrar(textosCocina.avisos.error);
    },
  });

  const marcarListo = useMutation({
    mutationFn: (id: string) => marcarPedidoListo(repositorioCocina, id),
    onSuccess: (pedido) => {
      refrescar();
      mostrar(textosCocina.avisos.listo(pedido.codigo));
    },
    onError: () => {
      refrescar();
      mostrar(textosCocina.avisos.error);
    },
  });

  const mover = useMutation({
    mutationFn: async ({ id, acciones }: { id: string; acciones: readonly AccionCocina[] }) => {
      let pedido: PedidoCocina | null = null;
      for (const accion of acciones) {
        pedido =
          accion === "empezar"
            ? await empezarPedido(repositorioCocina, id)
            : await marcarPedidoListo(repositorioCocina, id);
      }
      return pedido;
    },
    onSuccess: (pedido) => {
      refrescar();
      if (!pedido) return;
      mostrar(
        pedido.etapa === "listo_para_entregar"
          ? textosCocina.avisos.listo(pedido.codigo)
          : textosCocina.avisos.empezado(pedido.codigo),
      );
    },
    onError: () => {
      refrescar();
      mostrar(textosCocina.avisos.error);
    },
  });

  return { empezar, marcarListo, mover };
}
