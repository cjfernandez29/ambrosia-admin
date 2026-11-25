"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { crearCategoriaPlato } from "../../aplicacion/crear-categoria-plato";
import { editarCategoriaPlato } from "../../aplicacion/editar-categoria-plato";
import { eliminarCategoriaPlato } from "../../aplicacion/eliminar-categoria-plato";
import { listarCategoriasPlato } from "../../aplicacion/listar-categorias-plato";
import type { CategoriaPlato } from "../../dominio/plato";
import { textosPlatos } from "../platos.textos";
import { clavesPlatos } from "./claves-consulta";
import { repositorioCategoriasPlato } from "./repositorio";

export function useCategoriasPlato() {
  return useQuery({
    queryKey: clavesPlatos.categorias,
    queryFn: () => listarCategoriasPlato(repositorioCategoriasPlato),
  });
}

export function useCrearCategoriaPlato() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  return useMutation({
    mutationFn: (entrada: unknown): Promise<CategoriaPlato> =>
      crearCategoriaPlato(repositorioCategoriasPlato, entrada),
    onSuccess: (categoria) => {
      void clienteConsultas.invalidateQueries({ queryKey: clavesPlatos.categorias });
      mostrar(textosPlatos.categoriaNueva.aviso(categoria.nombre));
    },
  });
}

export function useEditarCategoriaPlato(id: string) {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  return useMutation({
    mutationFn: (entrada: unknown): Promise<CategoriaPlato> =>
      editarCategoriaPlato(repositorioCategoriasPlato, id, entrada),
    onSuccess: (categoria) => {
      void clienteConsultas.invalidateQueries({ queryKey: clavesPlatos.categorias });
      mostrar(textosPlatos.categoriaNueva.avisoEditada(categoria.nombre));
    },
  });
}

export function useEliminarCategoriaPlato() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  return useMutation({
    mutationFn: (categoria: CategoriaPlato): Promise<void> =>
      eliminarCategoriaPlato(repositorioCategoriasPlato, categoria.id),
    onSuccess: (_resultado, categoria) => {
      void clienteConsultas.invalidateQueries({ queryKey: clavesPlatos.categorias });
      mostrar(textosPlatos.categoriaEliminar.aviso(categoria.nombre));
    },
  });
}
