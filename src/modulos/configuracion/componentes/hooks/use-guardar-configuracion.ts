"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { guardarFranjas } from "../../aplicacion/guardar-franjas";
import { guardarHorarioPedidos } from "../../aplicacion/guardar-horario-pedidos";
import { guardarMetodosPago } from "../../aplicacion/guardar-metodos-pago";
import { guardarPuntosRecojo } from "../../aplicacion/guardar-puntos-recojo";
import { guardarZonas } from "../../aplicacion/guardar-zonas";
import type { Configuracion } from "../../dominio/configuracion";
import type { RepositorioConfiguracion } from "../../dominio/repositorio-configuracion";
import { useAvisos } from "@/shared/hooks";
import { textosConfiguracion } from "../configuracion.textos";
import { clavesConfiguracion } from "./claves-consulta";
import { repositorioConfiguracion } from "./repositorio";

type CasoDeGuardado = (
  repositorio: RepositorioConfiguracion,
  entrada: unknown,
) => Promise<Configuracion>;

function useGuardarBloque(guardar: CasoDeGuardado, aviso: string) {
  const clienteConsultas = useQueryClient();
  const mostrar = useAvisos((estado) => estado.mostrar);

  return useMutation({
    mutationFn: (entrada: unknown) => guardar(repositorioConfiguracion, entrada),
    onSuccess: (configuracion) => {
      clienteConsultas.setQueryData(clavesConfiguracion.todo, configuracion);
      mostrar(aviso);
    },
  });
}

export function useGuardarPedidos() {
  return useGuardarBloque(guardarHorarioPedidos, textosConfiguracion.pedidos.avisoGuardado);
}

export function useGuardarFranjas() {
  return useGuardarBloque(guardarFranjas, textosConfiguracion.franjas.avisoGuardado);
}

export function useGuardarZonas() {
  return useGuardarBloque(guardarZonas, textosConfiguracion.zonas.avisoGuardado);
}

export function useGuardarPuntosRecojo() {
  return useGuardarBloque(guardarPuntosRecojo, textosConfiguracion.puntosRecojo.avisoGuardado);
}

export function useGuardarMetodosPago() {
  return useGuardarBloque(guardarMetodosPago, textosConfiguracion.metodosPago.avisoGuardado);
}
