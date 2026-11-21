"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { RUTAS } from "@/shared/config/routes";
import { cerrarSesion } from "../../aplicacion/cerrar-sesion";
import { useSesionStore } from "../../infraestructura/stores/sesion.store";
import { proveedorSesion } from "./proveedor-sesion";

export function useCerrarSesion() {
  const router = useRouter();
  const clienteConsultas = useQueryClient();
  const limpiar = useSesionStore((estado) => estado.limpiar);

  const mutacion = useMutation({
    mutationFn: () => cerrarSesion(proveedorSesion),
    onSettled: () => {
      limpiar({ porUsuario: true });
      clienteConsultas.clear();
      router.replace(RUTAS.ingresar);
    },
  });

  return {
    cerrarSesion: () => mutacion.mutate(),
    cerrando: mutacion.isPending,
  };
}
