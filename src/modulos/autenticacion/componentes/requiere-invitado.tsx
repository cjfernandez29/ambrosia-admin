"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { rutaInicialDe } from "../dominio/permisos";
import { useSesion } from "./hooks/use-sesion";
import { PantallaCargando } from "./pantalla-cargando";

export function RequiereInvitado({ children }: { children: ReactNode }) {
  const { sesion, hidratada } = useSesion();
  const router = useRouter();
  const revisada = useRef(false);

  useEffect(() => {
    if (!hidratada || revisada.current) return;
    revisada.current = true;
    if (sesion) router.replace(rutaInicialDe(sesion.usuario.rol));
  }, [hidratada, sesion, router]);

  if (!hidratada || sesion) return <PantallaCargando />;
  return children;
}
