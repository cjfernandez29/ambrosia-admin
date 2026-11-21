"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { RUTAS } from "@/shared/config/routes";
import { useAvisos } from "@/shared/hooks";
import { escucharNoAutenticado } from "@/shared/infraestructura/auth-events";
import { estaVigente } from "../dominio/sesion";
import { useSesionStore } from "../infraestructura/stores/sesion.store";
import { textosAutenticacion } from "./autenticacion.textos";
import { PARAMETRO_VOLVER } from "./hooks/use-iniciar-sesion";
import { useSesion } from "./hooks/use-sesion";
import { useVerificarSesion } from "./hooks/use-verificar-sesion";
import { PantallaCargando } from "./pantalla-cargando";

export function RequiereSesion({ children }: { children: ReactNode }) {
  const { sesion, hidratada } = useSesion();
  const cerradaPorUsuario = useSesionStore((estado) => estado.cerradaPorUsuario);
  const limpiar = useSesionStore((estado) => estado.limpiar);
  const mostrarAviso = useAvisos((estado) => estado.mostrar);
  const router = useRouter();
  const ruta = usePathname();

  useVerificarSesion(hidratada && sesion !== null);

  useEffect(
    () =>
      escucharNoAutenticado(() => {
        limpiar();
        mostrarAviso(textosAutenticacion.sesionTerminada);
      }),
    [limpiar, mostrarAviso],
  );

  useEffect(() => {
    if (!hidratada) return;
    if (sesion) {
      if (!estaVigente(sesion, new Date())) limpiar();
      return;
    }
    if (cerradaPorUsuario) {
      router.replace(RUTAS.ingresar);
      return;
    }
    const volver = `${ruta}${window.location.search}`;
    router.replace(`${RUTAS.ingresar}?${PARAMETRO_VOLVER}=${encodeURIComponent(volver)}`);
  }, [hidratada, sesion, cerradaPorUsuario, ruta, router, limpiar]);

  if (!hidratada || !sesion) return <PantallaCargando />;
  return children;
}
