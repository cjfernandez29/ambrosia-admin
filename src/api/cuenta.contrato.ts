import { z } from "zod";
import { LONGITUD_MAXIMA_CONTRASENA } from "./sesion.contrato";
import { LONGITUD_MINIMA_CONTRASENA_NUEVA } from "./usuarios.contrato";

export const esquemaCambiarContrasenaDto = z
  .object({
    contrasenaActual: z.string().min(1).max(LONGITUD_MAXIMA_CONTRASENA),
    contrasenaNueva: z
      .string()
      .min(LONGITUD_MINIMA_CONTRASENA_NUEVA)
      .max(LONGITUD_MAXIMA_CONTRASENA),
  })
  .refine(({ contrasenaActual, contrasenaNueva }) => contrasenaActual !== contrasenaNueva, {
    path: ["contrasenaNueva"],
    message: "La contraseña nueva debe ser distinta de la actual.",
  });

export type CambiarContrasenaDto = z.input<typeof esquemaCambiarContrasenaDto>;
