import { z } from "zod";

export const LONGITUD_MAXIMA_CORREO = 254;
export const LONGITUD_MAXIMA_CONTRASENA = 128;

export interface CredencialesIngreso {
  correo: string;
  contrasena: string;
}

export const esquemaCorreo = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(LONGITUD_MAXIMA_CORREO)
  .pipe(z.email());

export const esquemaContrasena = z.string().min(1).max(LONGITUD_MAXIMA_CONTRASENA);

export const esquemaCredencialesIngreso = z.object({
  correo: esquemaCorreo,
  contrasena: esquemaContrasena,
}) satisfies z.ZodType<CredencialesIngreso>;
