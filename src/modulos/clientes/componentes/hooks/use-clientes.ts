"use client";

import {
  infiniteQueryOptions,
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import { listarClientes } from "../../aplicacion/listar-clientes";
import { listarComentariosCliente } from "../../aplicacion/listar-comentarios-cliente";
import { listarHistorialCliente } from "../../aplicacion/listar-historial-cliente";
import { obtenerCliente } from "../../aplicacion/obtener-cliente";
import { tieneMasPaginas, type FiltroClientes } from "../../dominio/cliente";
import { crearRepositorioClientes } from "../../infraestructura/fabrica-repositorio-clientes";

const repositorio = crearRepositorioClientes();

export const clavesClientes = {
  todos: ["clientes"] as const,
  lista: (filtro: FiltroClientes) => ["clientes", "lista", filtro] as const,
  ficha: (id: string) => ["clientes", "ficha", id] as const,
  historial: (id: string) => ["clientes", "historial", id] as const,
  comentarios: (id: string) => ["clientes", "comentarios", id] as const,
};

export function useClientes(filtro: FiltroClientes) {
  return useQuery({
    queryKey: clavesClientes.lista(filtro),
    queryFn: () => listarClientes(repositorio, filtro),
    placeholderData: keepPreviousData,
  });
}

export function useCliente(id: string) {
  return useQuery({
    queryKey: clavesClientes.ficha(id),
    queryFn: () => obtenerCliente(repositorio, id),
    retry: false,
  });
}

export function useHistorialCliente(id: string) {
  return useInfiniteQuery({
    queryKey: clavesClientes.historial(id),
    queryFn: ({ pageParam }) => listarHistorialCliente(repositorio, id, pageParam),
    initialPageParam: 1,
    getNextPageParam: (ultima) => (tieneMasPaginas(ultima) ? ultima.pagina + 1 : undefined),
  });
}

function opcionesComentarios(id: string) {
  return infiniteQueryOptions({
    queryKey: clavesClientes.comentarios(id),
    queryFn: ({ pageParam }) => listarComentariosCliente(repositorio, id, pageParam),
    initialPageParam: 1,
    getNextPageParam: (ultima) => (tieneMasPaginas(ultima) ? ultima.pagina + 1 : undefined),
  });
}

export function useComentariosCliente(id: string) {
  return useInfiniteQuery(opcionesComentarios(id));
}

export function usePrecargarComentariosCliente(id: string) {
  const clienteConsultas = useQueryClient();
  useEffect(() => {
    void clienteConsultas.prefetchInfiniteQuery(opcionesComentarios(id));
  }, [clienteConsultas, id]);
}
