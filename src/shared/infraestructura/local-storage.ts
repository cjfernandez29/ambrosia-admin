import type { z } from "zod";

export interface AlmacenamientoValidado<T> {
  leer(): T | null;
  guardar(valor: T): void;
  borrar(): void;
}

function obtenerAlmacenamiento(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function crearAlmacenamientoValidado<T>(
  clave: string,
  esquema: z.ZodType<T>,
): AlmacenamientoValidado<T> {
  function borrar(): void {
    try {
      obtenerAlmacenamiento()?.removeItem(clave);
    } catch {}
  }

  return {
    leer() {
      try {
        const crudo = obtenerAlmacenamiento()?.getItem(clave);
        if (crudo == null) return null;
        const resultado = esquema.safeParse(JSON.parse(crudo));
        if (resultado.success) return resultado.data;
        borrar();
        return null;
      } catch {
        borrar();
        return null;
      }
    },
    guardar(valor) {
      try {
        obtenerAlmacenamiento()?.setItem(clave, JSON.stringify(esquema.parse(valor)));
      } catch {}
    },
    borrar,
  };
}
