"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { claveDiaLima } from "../utils/dates";
import { EncabezadoAdmin } from "./encabezado-admin";

function suscribirse(): () => void {
  return () => {};
}

function diaDeHoy(): string {
  return claveDiaLima(new Date());
}

function sinDiaEnServidor(): null {
  return null;
}

export interface PropsEncabezadoConFecha {
  titulo: string;
  descripcion?: string;
  accion?: ReactNode;
}

export function EncabezadoConFecha({ titulo, descripcion, accion }: PropsEncabezadoConFecha) {
  const dia = useSyncExternalStore(suscribirse, diaDeHoy, sinDiaEnServidor);
  const fecha = dia ? new Date(`${dia}T12:00:00-05:00`) : undefined;
  return (
    <EncabezadoAdmin titulo={titulo} fecha={fecha} descripcion={descripcion} accion={accion} />
  );
}
