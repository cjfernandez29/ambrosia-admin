import { ErrorAplicacion, ErrorValidacion } from "./errors";

export function mensajeDeError(error: unknown, respaldo: string): string | null {
  if (!error) return null;
  if (error instanceof ErrorAplicacion && error.codigo === "REGLA_NEGOCIO") return error.message;
  if (error instanceof ErrorValidacion) {
    return Object.values(error.campos ?? {})[0] ?? respaldo;
  }
  return respaldo;
}

export function camposDeError(error: unknown): Readonly<Record<string, string>> {
  return error instanceof ErrorAplicacion ? (error.campos ?? {}) : {};
}
