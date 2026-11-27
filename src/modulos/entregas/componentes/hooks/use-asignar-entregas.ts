"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { asignarRepartidor } from "../../aplicacion/asignar-repartidor";
import { listarPedidosListos } from "../../aplicacion/listar-pedidos-listos";
import { listarRepartidoresActivos } from "../../aplicacion/listar-repartidores-activos";
import { registrarEntregaDirecta } from "../../aplicacion/registrar-entrega-directa";
import { INTERVALO_SONDEO_MS, sinPedidoListo, type PedidoListo } from "../../dominio/entrega";
import { textosEntregas } from "../entregas.textos";
import { repositorioEntregas } from "./repositorios";

const textos = textosEntregas.asignar;

export const clavesAsignar = {
  listos: ["pedidos", "entregas", "listos"] as const,
  repartidores: ["pedidos", "entregas", "repartidores"] as const,
};

export function usePedidosListos() {
  return useQuery({
    queryKey: clavesAsignar.listos,
    queryFn: () => listarPedidosListos(repositorioEntregas),
    refetchInterval: INTERVALO_SONDEO_MS,
    refetchIntervalInBackground: false,
  });
}

export function useRepartidoresActivos(activo: boolean) {
  return useQuery({
    queryKey: clavesAsignar.repartidores,
    queryFn: () => listarRepartidoresActivos(repositorioEntregas),
    enabled: activo,
  });
}

interface ContextoOptimista {
  anterior: PedidoListo[] | undefined;
}

export function useAccionesAsignar() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  async function quitarDeListos(pedidoId: string): Promise<ContextoOptimista> {
    await clienteConsultas.cancelQueries({ queryKey: clavesAsignar.listos, exact: true });
    const anterior = clienteConsultas.getQueryData<PedidoListo[]>(clavesAsignar.listos);
    clienteConsultas.setQueryData<PedidoListo[]>(clavesAsignar.listos, (pedidos) =>
      pedidos ? sinPedidoListo(pedidos, pedidoId) : pedidos,
    );
    return { anterior };
  }

  function revertir(contexto: ContextoOptimista | undefined) {
    if (contexto?.anterior) clienteConsultas.setQueryData(clavesAsignar.listos, contexto.anterior);
    mostrar(textos.avisos.error);
  }

  async function sincronizar() {
    await clienteConsultas.invalidateQueries({ queryKey: ["pedidos"], refetchType: "none" });
    await clienteConsultas.invalidateQueries({ queryKey: clavesAsignar.listos, exact: true });
  }

  const entregaDirecta = useMutation({
    mutationKey: ["pedidos", "entregas", "entrega-directa"],
    mutationFn: (pedidoId: string) => registrarEntregaDirecta(repositorioEntregas, pedidoId),
    onMutate: quitarDeListos,
    onError: (_error, _pedidoId, contexto) => revertir(contexto),
    onSuccess: (entrega) => mostrar(textos.avisos.entregaDirecta(entrega.codigo)),
    onSettled: sincronizar,
  });

  const asignar = useMutation({
    mutationKey: ["pedidos", "entregas", "asignar"],
    mutationFn: ({
      pedidoId,
      repartidorId,
    }: {
      pedidoId: string;
      repartidorId: string;
      repartidor: string;
    }) => asignarRepartidor(repositorioEntregas, pedidoId, repartidorId),
    onMutate: ({ pedidoId }) => quitarDeListos(pedidoId),
    onError: (_error, _variables, contexto) => revertir(contexto),
    onSuccess: (entrega, { repartidor }) =>
      mostrar(textos.avisos.asignado(entrega.codigo, repartidor)),
    onSettled: sincronizar,
  });

  return { entregaDirecta, asignar };
}
