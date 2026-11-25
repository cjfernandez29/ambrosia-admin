"use client";

import { useRef, useState } from "react";

export type ConClave<T> = T & { clave: string };

export function useFilasEditables<T>(inicial: readonly T[]) {
  const contador = useRef(0);
  const [filas, setFilas] = useState<ConClave<T>[]>(() =>
    inicial.map((fila, indice) => ({ ...fila, clave: `fila-${indice}` })),
  );

  function cambiar(clave: string, cambio: Partial<T>) {
    setFilas((actuales) =>
      actuales.map((fila) => (fila.clave === clave ? { ...fila, ...cambio } : fila)),
    );
  }

  function agregar(fila: T) {
    contador.current += 1;
    const clave = `fila-nueva-${contador.current}`;
    setFilas((actuales) => [...actuales, { ...fila, clave }]);
  }

  function quitar(clave: string) {
    setFilas((actuales) => actuales.filter((fila) => fila.clave !== clave));
  }

  return { filas, cambiar, agregar, quitar };
}

export function numeroDeNueva(filas: readonly { id?: string | undefined }[], indice: number) {
  return filas.slice(0, indice + 1).filter((fila) => !fila.id).length;
}
