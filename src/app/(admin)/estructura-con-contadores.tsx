"use client";

import type { ReactNode } from "react";
import { useContadoresMenu } from "@/modulos/dashboard";
import { EstructuraAdmin } from "@/modulos/navegacion";

export function EstructuraConContadores({ children }: { children: ReactNode }) {
  const contadores = useContadoresMenu();
  return <EstructuraAdmin contadores={contadores}>{children}</EstructuraAdmin>;
}
