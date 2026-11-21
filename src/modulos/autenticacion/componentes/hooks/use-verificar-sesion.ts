"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { obtenerSesionActual } from "../../aplicacion/obtener-sesion-actual";
import { useSesionStore } from "../../infraestructura/stores/sesion.store";
import { clavesAutenticacion } from "./claves-consulta";
import { proveedorSesion } from "./proveedor-sesion";

export function useVerificarSesion(activa: boolean) {
  const limpiar = useSesionStore((estado) => estado.limpiar);
  const consulta = useQuery({
    queryKey: clavesAutenticacion.sesion,
    queryFn: () => obtenerSesionActual(proveedorSesion),
    enabled: activa,
    staleTime: Infinity,
  });
  const sinSesionEnServidor = consulta.isSuccess && consulta.data === null;

  useEffect(() => {
    if (activa && sinSesionEnServidor) limpiar();
  }, [activa, sinSesionEnServidor, limpiar]);
}
