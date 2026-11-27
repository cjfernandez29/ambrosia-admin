"use client";

import type { ReactNode } from "react";
import { useContadoresMenu } from "@/modulos/dashboard";
import { ProveedorContadoresMenu } from "@/modulos/navegacion";

export function ContadoresDelMenu({ children }: { children: ReactNode }) {
  const contadores = useContadoresMenu();
  return <ProveedorContadoresMenu contadores={contadores}>{children}</ProveedorContadoresMenu>;
}
