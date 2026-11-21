import { z } from "zod";
import {
  ErrorAplicacion,
  ErrorConflicto,
  ErrorNoAutenticado,
  ErrorNoEncontrado,
  ErrorSinPermiso,
  ErrorValidacion,
} from "./errors";

const esquemaFormaErrorApi = z.object({
  estado: z.number().int(),
  codigo: z.string(),
  campos: z.record(z.string(), z.string()).optional(),
});

function traducirError(error: unknown): unknown {
  if (!(error instanceof Error) || error instanceof ErrorAplicacion) return error;
  const forma = esquemaFormaErrorApi.safeParse(error);
  if (!forma.success) return error;
  const { estado, codigo, campos } = forma.data;
  const opciones = { cause: error, campos };
  if (estado === 401 && codigo === "NO_AUTENTICADO") {
    return new ErrorNoAutenticado(error.message, opciones);
  }
  if (estado === 403 && codigo === "SIN_PERMISO") {
    return new ErrorSinPermiso(error.message, opciones);
  }
  switch (estado) {
    case 404:
      return new ErrorNoEncontrado(error.message, opciones);
    case 409:
      return new ErrorConflicto(error.message, opciones);
    case 422:
      return new ErrorValidacion(error.message, { ...opciones, codigo });
    default:
      return new ErrorAplicacion(codigo, error.message, opciones);
  }
}

export function conErroresDeDominio<T>(fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    throw traducirError(error);
  }
}

export async function conErroresDeDominioAsync<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw traducirError(error);
  }
}
