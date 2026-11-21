"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { EncabezadoAdmin } from "@/shared/componentes";
import { claveDiaLima } from "@/shared/utils/dates";

function suscribirse(): () => void {
  return () => {};
}

function diaDeHoy(): string {
  return claveDiaLima(new Date());
}

function sinDiaEnServidor(): null {
  return null;
}

export interface PropsEncabezadoPagina {
  titulo: string;
  descripcion?: string;
  accion?: ReactNode;
}

export function EncabezadoPagina({ titulo, descripcion, accion }: PropsEncabezadoPagina) {
  const dia = useSyncExternalStore(suscribirse, diaDeHoy, sinDiaEnServidor);
  const fecha = dia ? new Date(`${dia}T12:00:00-05:00`) : undefined;
  return (
    <EncabezadoAdmin titulo={titulo} fecha={fecha} descripcion={descripcion} accion={accion} />
  );
}
