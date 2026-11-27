"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { empezarPedido } from "../../aplicacion/empezar-pedido";
import { marcarPedidoListo } from "../../aplicacion/marcar-pedido-listo";
import {
  etapaTrasAcciones,
  type AccionCocina,
  type PedidoCocina,
} from "../../dominio/pedido-cocina";
import { textosCocina } from "../cocina.textos";
import { clavesCocina } from "./claves-consulta";
import { repositorioCocina } from "./repositorio";

interface ContextoOptimista {
  anterior: PedidoCocina[] | undefined;
}

interface Movimiento {
  id: string;
  acciones: readonly AccionCocina[];
}

export function useAccionesCocina() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  async function moverEnPantalla({ id, acciones }: Movimiento): Promise<ContextoOptimista> {
    await clienteConsultas.cancelQueries({ queryKey: clavesCocina.pedidos, exact: true });
    const anterior = clienteConsultas.getQueryData<PedidoCocina[]>(clavesCocina.pedidos);
    clienteConsultas.setQueryData<PedidoCocina[]>(clavesCocina.pedidos, (pedidos) =>
      pedidos?.map((pedido) =>
        pedido.id === id ? { ...pedido, etapa: etapaTrasAcciones(pedido.etapa, acciones) } : pedido,
      ),
    );
    return { anterior };
  }

  function revertir(contexto: ContextoOptimista | undefined) {
    if (contexto?.anterior) clienteConsultas.setQueryData(clavesCocina.pedidos, contexto.anterior);
    mostrar(textosCocina.avisos.error);
  }

  function sincronizar() {
    void clienteConsultas.invalidateQueries({ queryKey: ["pedidos"], refetchType: "none" });
    void clienteConsultas.invalidateQueries({ queryKey: clavesCocina.pedidos, exact: true });
  }

  const empezar = useMutation({
    mutationKey: ["pedidos", "cocina", "empezar"],
    mutationFn: (id: string) => empezarPedido(repositorioCocina, id),
    onMutate: (id) => moverEnPantalla({ id, acciones: ["empezar"] }),
    onSuccess: (pedido) => mostrar(textosCocina.avisos.empezado(pedido.codigo)),
    onError: (_error, _id, contexto) => revertir(contexto),
    onSettled: sincronizar,
  });

  const marcarListo = useMutation({
    mutationKey: ["pedidos", "cocina", "listo"],
    mutationFn: (id: string) => marcarPedidoListo(repositorioCocina, id),
    onMutate: (id) => moverEnPantalla({ id, acciones: ["listo"] }),
    onSuccess: (pedido) => mostrar(textosCocina.avisos.listo(pedido.codigo)),
    onError: (_error, _id, contexto) => revertir(contexto),
    onSettled: sincronizar,
  });

  const mover = useMutation({
    mutationKey: ["pedidos", "cocina", "mover"],
    mutationFn: async ({ id, acciones }: Movimiento) => {
      let pedido: PedidoCocina | null = null;
      for (const accion of acciones) {
        pedido =
          accion === "empezar"
            ? await empezarPedido(repositorioCocina, id)
            : await marcarPedidoListo(repositorioCocina, id);
      }
      return pedido;
    },
    onMutate: moverEnPantalla,
    onSuccess: (pedido) => {
      if (!pedido) return;
      mostrar(
        pedido.etapa === "listo_para_entregar"
          ? textosCocina.avisos.listo(pedido.codigo)
          : textosCocina.avisos.empezado(pedido.codigo),
      );
    },
    onError: (_error, _movimiento, contexto) => revertir(contexto),
    onSettled: sincronizar,
  });

  return { empezar, marcarListo, mover };
}
