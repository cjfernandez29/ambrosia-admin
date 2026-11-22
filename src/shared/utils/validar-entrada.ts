import type { z } from "zod";
import { ErrorValidacion } from "../infraestructura/errors";

const CAMPO_RAIZ = "_raiz";

export function validarEntradaDeUsuario<T>(esquema: z.ZodType<T>, entrada: unknown): T {
  const resultado = esquema.safeParse(entrada);
  if (resultado.success) return resultado.data;
  const campos: Record<string, string> = {};
  for (const problema of resultado.error.issues) {
    const campo = problema.path.length > 0 ? problema.path.join(".") : CAMPO_RAIZ;
    campos[campo] ??= problema.message;
  }
  throw new ErrorValidacion("Los datos ingresados no son válidos.", { campos });
}
