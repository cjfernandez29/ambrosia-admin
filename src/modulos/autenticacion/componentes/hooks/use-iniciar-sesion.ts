"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { iniciarSesion } from "../../aplicacion/iniciar-sesion";
import type { CredencialesIngreso } from "../../dominio/credenciales-ingreso";
import { destinoSeguro } from "../../dominio/destino-seguro";
import { useSesionStore } from "../../infraestructura/stores/sesion.store";
import { clavesAutenticacion } from "./claves-consulta";
import { proveedorSesion } from "./proveedor-sesion";

export const PARAMETRO_VOLVER = "volver";

export function useIniciarSesion() {
  const router = useRouter();
  const clienteConsultas = useQueryClient();
  const guardar = useSesionStore((estado) => estado.guardar);

  const mutacion = useMutation({
    mutationFn: (credenciales: CredencialesIngreso) => iniciarSesion(proveedorSesion, credenciales),
    onSuccess: (sesion) => {
      const volver = new URLSearchParams(window.location.search).get(PARAMETRO_VOLVER);
      clienteConsultas.setQueryData(clavesAutenticacion.sesion, sesion);
      router.replace(destinoSeguro(volver, sesion.usuario.rol));
      guardar(sesion);
    },
  });

  return {
    ingresar: mutacion.mutate,
    ingresando: mutacion.isPending || mutacion.isSuccess,
    error: mutacion.error,
    limpiarError: mutacion.reset,
  };
}
