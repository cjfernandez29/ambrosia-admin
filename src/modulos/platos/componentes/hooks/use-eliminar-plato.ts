"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { eliminarPlato } from "../../aplicacion/eliminar-plato";
import type { PlatoCatalogo } from "../../dominio/plato";
import { textosPlatos } from "../platos.textos";
import { clavesPlatos } from "./claves-consulta";
import { repositorioPlatos } from "./repositorio";

export function useEliminarPlato() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  return useMutation({
    mutationFn: (plato: PlatoCatalogo): Promise<void> => eliminarPlato(repositorioPlatos, plato.id),
    onSuccess: (_resultado, plato) => {
      void clienteConsultas.invalidateQueries({ queryKey: clavesPlatos.todos });
      mostrar(textosPlatos.aviso.eliminado(plato.nombre));
    },
  });
}
