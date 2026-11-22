"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { cambiarEstadoUsuario } from "../../aplicacion/cambiar-estado-usuario";
import { crearUsuario } from "../../aplicacion/crear-usuario";
import { editarUsuario } from "../../aplicacion/editar-usuario";
import { listarUsuarios } from "../../aplicacion/listar-usuarios";
import type { FiltroUsuarios, UsuarioEquipo } from "../../dominio/usuario-equipo";
import { textosUsuarios } from "../usuarios.textos";
import { repositorioUsuarios } from "./repositorio";

export const clavesUsuarios = {
  todos: ["usuarios"] as const,
  lista: (filtro: FiltroUsuarios) => ["usuarios", "lista", filtro] as const,
};

export function useUsuarios(filtro: FiltroUsuarios) {
  return useQuery({
    queryKey: clavesUsuarios.lista(filtro),
    queryFn: () => listarUsuarios(repositorioUsuarios, filtro),
    placeholderData: keepPreviousData,
  });
}

export function useGuardarUsuario(idEnEdicion: string | null) {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  return useMutation({
    mutationFn: (entrada: unknown): Promise<UsuarioEquipo> =>
      idEnEdicion
        ? editarUsuario(repositorioUsuarios, idEnEdicion, entrada)
        : crearUsuario(repositorioUsuarios, entrada),
    onSuccess: (usuario) => {
      void clienteConsultas.invalidateQueries({ queryKey: clavesUsuarios.todos });
      void clienteConsultas.invalidateQueries({
        queryKey: ["pedidos", "entregas", "repartidores"],
      });
      mostrar(
        idEnEdicion
          ? textosUsuarios.avisos.editado(usuario.nombre)
          : textosUsuarios.avisos.creado(usuario.nombre),
      );
    },
  });
}

export function useCambiarEstadoUsuario() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  return useMutation({
    mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
      cambiarEstadoUsuario(repositorioUsuarios, id, activo),
    onSuccess: (usuario) => {
      void clienteConsultas.invalidateQueries({ queryKey: clavesUsuarios.todos });
      void clienteConsultas.invalidateQueries({
        queryKey: ["pedidos", "entregas", "repartidores"],
      });
      mostrar(
        usuario.activo
          ? textosUsuarios.avisos.activado(usuario.nombre)
          : textosUsuarios.avisos.desactivado(usuario.nombre),
      );
    },
    onError: () => mostrar(textosUsuarios.avisos.error),
  });
}
