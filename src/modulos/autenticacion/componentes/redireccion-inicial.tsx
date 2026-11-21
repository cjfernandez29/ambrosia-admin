"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { RUTAS } from "@/shared/config/routes";
import { rutaInicialDe } from "../dominio/permisos";
import { useSesion } from "./hooks/use-sesion";
import { PantallaCargando } from "./pantalla-cargando";

export function RedireccionInicial() {
  const { usuario, hidratada } = useSesion();
  const router = useRouter();
  const rol = usuario?.rol ?? null;

  useEffect(() => {
    if (hidratada) router.replace(rol ? rutaInicialDe(rol) : RUTAS.ingresar);
  }, [hidratada, rol, router]);

  return <PantallaCargando />;
}
