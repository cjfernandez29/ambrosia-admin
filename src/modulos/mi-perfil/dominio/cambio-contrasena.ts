import { z } from "zod";

export const LONGITUD_MINIMA_CONTRASENA_NUEVA = 12;
export const LONGITUD_MAXIMA_CONTRASENA = 128;

export interface CambioContrasena {
  contrasenaActual: string;
  contrasenaNueva: string;
}

export const esquemaCambioContrasena = z
  .object({
    contrasenaActual: z
      .string()
      .min(1, "Escribe tu contraseña actual.")
      .max(LONGITUD_MAXIMA_CONTRASENA, "La contraseña es demasiado larga."),
    contrasenaNueva: z
      .string()
      .min(LONGITUD_MINIMA_CONTRASENA_NUEVA, "Usa al menos 12 caracteres.")
      .max(LONGITUD_MAXIMA_CONTRASENA, "La contraseña es demasiado larga."),
  })
  .refine(({ contrasenaActual, contrasenaNueva }) => contrasenaActual !== contrasenaNueva, {
    path: ["contrasenaNueva"],
    message: "La contraseña nueva debe ser distinta de la actual.",
  }) satisfies z.ZodType<CambioContrasena>;
