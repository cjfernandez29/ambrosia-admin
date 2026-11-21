"use client";

import { useEffect } from "react";
import { hidratarSesion, useSesionStore } from "../../infraestructura/stores/sesion.store";

export function useSesion() {
  const sesion = useSesionStore((estado) => estado.sesion);
  const hidratada = useSesionStore((estado) => estado.hidratada);

  useEffect(() => {
    hidratarSesion();
  }, []);

  return { sesion, usuario: sesion?.usuario ?? null, hidratada };
}
