"use client";

import { useEffect, useState } from "react";

export function useValorDiferido<T>(valor: T, esperaMs: number): T {
  const [diferido, setDiferido] = useState(valor);

  useEffect(() => {
    const temporizador = setTimeout(() => setDiferido(valor), esperaMs);
    return () => clearTimeout(temporizador);
  }, [valor, esperaMs]);

  return diferido;
}
