"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { ContadoresMenu } from "./secciones-navegacion";

const ContextoContadoresMenu = createContext<ContadoresMenu | null>(null);

export interface PropsProveedorContadoresMenu {
  contadores: ContadoresMenu | null;
  children: ReactNode;
}

export function ProveedorContadoresMenu({ contadores, children }: PropsProveedorContadoresMenu) {
  return (
    <ContextoContadoresMenu.Provider value={contadores}>{children}</ContextoContadoresMenu.Provider>
  );
}

export function useContadoresDelMenu(): ContadoresMenu | null {
  return useContext(ContextoContadoresMenu);
}
