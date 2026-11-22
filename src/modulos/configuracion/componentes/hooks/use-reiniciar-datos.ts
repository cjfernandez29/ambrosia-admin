"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { reiniciarDatosDemo } from "../../aplicacion/reiniciar-datos-demo";
import { crearReiniciadorDatos } from "../../infraestructura/fabrica-reiniciador-datos";
import { textosConfiguracion } from "../configuracion.textos";

const reiniciador = crearReiniciadorDatos();

export const hayReiniciadorDeDatos = reiniciador !== null;

export function useReiniciarDatos() {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  return useMutation({
    mutationFn: async () => {
      if (reiniciador) await reiniciarDatosDemo(reiniciador);
    },
    onSuccess: () => {
      void clienteConsultas.invalidateQueries();
      mostrar(textosConfiguracion.datosDemo.aviso);
    },
    onError: () => mostrar(textosConfiguracion.datosDemo.error),
  });
}
