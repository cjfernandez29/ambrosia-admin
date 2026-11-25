"use client";

import { createContext, useContext, useLayoutEffect, type ReactNode } from "react";

interface ValorRanuraEncabezado {
  contenido: ReactNode;
  registrar: () => () => void;
}

const ContextoRanuraEncabezado = createContext<ValorRanuraEncabezado | null>(null);

export interface PropsProveedorRanuraEncabezado {
  contenido: ReactNode;
  registrar: () => () => void;
  children: ReactNode;
}

export function ProveedorRanuraEncabezado({
  contenido,
  registrar,
  children,
}: PropsProveedorRanuraEncabezado) {
  return (
    <ContextoRanuraEncabezado.Provider value={{ contenido, registrar }}>
      {children}
    </ContextoRanuraEncabezado.Provider>
  );
}

export function useRanuraEncabezado(): ReactNode {
  const valor = useContext(ContextoRanuraEncabezado);
  const registrar = valor?.registrar;
  useLayoutEffect(() => (registrar ? registrar() : undefined), [registrar]);
  return valor?.contenido ?? null;
}
