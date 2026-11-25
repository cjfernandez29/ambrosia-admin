"use client";

import { useMutation } from "@tanstack/react-query";
import { useAvisos } from "@/shared/hooks";
import { cambiarContrasena } from "../../aplicacion/cambiar-contrasena";
import { textosMiPerfil } from "../mi-perfil.textos";
import { repositorioCuenta } from "./repositorio";

export function useCambiarContrasena() {
  const mostrar = useAvisos((estado) => estado.mostrar);

  return useMutation({
    mutationFn: (entrada: unknown) => cambiarContrasena(repositorioCuenta, entrada),
    onSuccess: () => mostrar(textosMiPerfil.contrasena.aviso),
  });
}
