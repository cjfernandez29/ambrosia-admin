"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { agregarPlatoASeccion } from "../../aplicacion/agregar-plato-a-seccion";
import { cambiarDisponibilidad } from "../../aplicacion/cambiar-disponibilidad";
import { quitarPlatoDeSeccion } from "../../aplicacion/quitar-plato-de-seccion";
import {
  conDisponibilidad,
  type IdSeccionMenu,
  type MenuDelDia,
} from "../../dominio/menu-del-dia";
import { textosMenuDelDia } from "../menu-del-dia.textos";
import { clavesMenuDelDia } from "./claves-consulta";
import { repositorioMenuDelDia } from "./repositorio";

interface AccionPlato {
  seccion: IdSeccionMenu;
  platoId: string;
  nombre: string;
}

export function useAccionesMenu() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  function alExito(menu: MenuDelDia, aviso: string) {
    clienteConsultas.setQueryData(clavesMenuDelDia.hoy, menu);
    mostrar(aviso);
  }

  function alFallar() {
    mostrar(textosMenuDelDia.avisos.error);
  }

  const agregar = useMutation({
    mutationFn: ({ seccion, platoId }: AccionPlato) =>
      agregarPlatoASeccion(repositorioMenuDelDia, seccion, platoId),
    onSuccess: (menu, { nombre }) => alExito(menu, textosMenuDelDia.avisos.agregado(nombre)),
    onError: alFallar,
  });

  const quitar = useMutation({
    mutationFn: ({ seccion, platoId }: AccionPlato) =>
      quitarPlatoDeSeccion(repositorioMenuDelDia, seccion, platoId),
    onSuccess: (menu, { nombre }) => alExito(menu, textosMenuDelDia.avisos.quitado(nombre)),
    onError: alFallar,
  });

  const cambiar = useMutation({
    mutationKey: ["menu-del-dia", "disponibilidad"],
    mutationFn: ({ seccion, platoId, activo }: AccionPlato & { activo: boolean }) =>
      cambiarDisponibilidad(repositorioMenuDelDia, seccion, platoId, activo),
    onMutate: async ({ seccion, platoId, activo }) => {
      await clienteConsultas.cancelQueries({ queryKey: clavesMenuDelDia.hoy });
      const anterior = clienteConsultas.getQueryData<MenuDelDia>(clavesMenuDelDia.hoy);
      if (anterior) {
        clienteConsultas.setQueryData(
          clavesMenuDelDia.hoy,
          conDisponibilidad(anterior, seccion, platoId, activo),
        );
      }
      return { anterior };
    },
    onSuccess: (menu, { nombre, activo }) =>
      alExito(
        menu,
        activo
          ? textosMenuDelDia.avisos.activado(nombre)
          : textosMenuDelDia.avisos.desactivado(nombre),
      ),
    onError: (_error, _accion, contexto) => {
      if (contexto?.anterior) clienteConsultas.setQueryData(clavesMenuDelDia.hoy, contexto.anterior);
      alFallar();
    },
    onSettled: () => void clienteConsultas.invalidateQueries({ queryKey: clavesMenuDelDia.hoy }),
  });

  return { agregar, quitar, cambiar };
}
