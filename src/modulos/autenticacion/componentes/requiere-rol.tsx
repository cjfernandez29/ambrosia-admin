"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { rutaInicialDe } from "../dominio/permisos";
import type { RolEquipo } from "../dominio/rol-equipo";
import { useSesion } from "./hooks/use-sesion";
import { PantallaCargando } from "./pantalla-cargando";

export interface PropsRequiereRol {
  roles: readonly RolEquipo[];
  children: ReactNode;
}

export function RequiereRol({ roles, children }: PropsRequiereRol) {
  const { usuario, hidratada } = useSesion();
  const router = useRouter();
  const rol = usuario?.rol ?? null;
  const permitido = rol !== null && roles.includes(rol);

  useEffect(() => {
    if (hidratada && rol !== null && !permitido) router.replace(rutaInicialDe(rol));
  }, [hidratada, rol, permitido, router]);

  if (!permitido) return <PantallaCargando completa={false} />;
  return children;
}
