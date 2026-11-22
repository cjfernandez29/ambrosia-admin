"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { asignarRepartidor } from "../../aplicacion/asignar-repartidor";
import { listarPedidosListos } from "../../aplicacion/listar-pedidos-listos";
import { listarRepartidoresActivos } from "../../aplicacion/listar-repartidores-activos";
import { registrarEntregaDirecta } from "../../aplicacion/registrar-entrega-directa";
import { INTERVALO_SONDEO_MS } from "../../dominio/entrega";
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

export function useAccionesAsignar() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  function refrescar() {
    void clienteConsultas.invalidateQueries({ queryKey: ["pedidos"] });
  }

  const entregaDirecta = useMutation({
    mutationFn: (pedidoId: string) => registrarEntregaDirecta(repositorioEntregas, pedidoId),
    onSuccess: (entrega) => {
      refrescar();
      mostrar(textos.avisos.entregaDirecta(entrega.codigo));
    },
    onError: () => {
      refrescar();
      mostrar(textos.avisos.error);
    },
  });

  const asignar = useMutation({
    mutationFn: ({
      pedidoId,
      repartidorId,
    }: {
      pedidoId: string;
      repartidorId: string;
      repartidor: string;
    }) => asignarRepartidor(repositorioEntregas, pedidoId, repartidorId),
    onSuccess: (entrega, { repartidor }) => {
      refrescar();
      mostrar(textos.avisos.asignado(entrega.codigo, repartidor));
    },
    onError: () => {
      refrescar();
      mostrar(textos.avisos.error);
    },
  });

  return { entregaDirecta, asignar };
}
