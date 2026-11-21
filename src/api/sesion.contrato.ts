import { z } from "zod";
import { esquemaFechaIso, esquemaId, esquemaRolEquipoDto } from "./comun.contrato";

export const LONGITUD_MAXIMA_CORREO = 254;
export const LONGITUD_MAXIMA_CONTRASENA = 128;

export const esquemaCorreoEquipo = z
  .string()
  .trim()
  .toLowerCase()
  .max(LONGITUD_MAXIMA_CORREO)
  .pipe(z.email());

export const esquemaIniciarSesionDto = z.object({
  correo: esquemaCorreoEquipo,
  contrasena: z.string().min(1).max(LONGITUD_MAXIMA_CONTRASENA),
});

export const esquemaUsuarioSesionDto = z.object({
  id: esquemaId,
  nombre: z.string().trim().min(2).max(80),
  correo: z.email().max(LONGITUD_MAXIMA_CORREO),
  rol: esquemaRolEquipoDto,
  iniciales: z.string().min(1).max(2),
});

export const esquemaSesionDto = z.object({
  usuario: esquemaUsuarioSesionDto,
  expiraEn: esquemaFechaIso,
});

export const esquemaCamposDemasiadosIntentosDto = z.object({
  reintentarEn: esquemaFechaIso,
});

export type IniciarSesionDto = z.infer<typeof esquemaIniciarSesionDto>;
export type UsuarioSesionDto = z.infer<typeof esquemaUsuarioSesionDto>;
export type SesionDto = z.infer<typeof esquemaSesionDto>;
