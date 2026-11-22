"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { crearPlato } from "../../aplicacion/crear-plato";
import { editarPlato } from "../../aplicacion/editar-plato";
import type { PlatoCatalogo } from "../../dominio/plato";
import { textosPlatos } from "../platos.textos";
import { clavesPlatos } from "./claves-consulta";
import { repositorioPlatos } from "./repositorio";

export function useGuardarPlato(idEnEdicion: string | null) {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  return useMutation({
    mutationFn: (entrada: unknown): Promise<PlatoCatalogo> =>
      idEnEdicion
        ? editarPlato(repositorioPlatos, idEnEdicion, entrada)
        : crearPlato(repositorioPlatos, entrada),
    onSuccess: (plato) => {
      void clienteConsultas.invalidateQueries({ queryKey: clavesPlatos.todos });
      mostrar(
        idEnEdicion
          ? textosPlatos.aviso.editado(plato.nombre)
          : textosPlatos.aviso.creado(plato.nombre),
      );
    },
  });
}
