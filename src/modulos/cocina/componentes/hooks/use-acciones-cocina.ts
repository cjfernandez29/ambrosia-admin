"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { empezarPedido } from "../../aplicacion/empezar-pedido";
import { marcarPedidoListo } from "../../aplicacion/marcar-pedido-listo";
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

  return { empezar, marcarListo };
}
