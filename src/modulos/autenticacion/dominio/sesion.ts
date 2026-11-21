import { z } from "zod";
import { esquemaUsuarioSesion, type UsuarioSesion } from "./usuario-sesion";

export interface Sesion {
  usuario: UsuarioSesion;
  expiraEn: Date;
}

const esquemaFecha = z
  .union([z.date(), z.iso.datetime({ offset: true }).transform((texto) => new Date(texto))])
  .refine((fecha) => !Number.isNaN(fecha.getTime()));

export const esquemaSesion = z.object({
  usuario: esquemaUsuarioSesion,
  expiraEn: esquemaFecha,
}) satisfies z.ZodType<Sesion>;

export function estaVigente(sesion: Sesion, ahora: Date): boolean {
  return sesion.expiraEn.getTime() > ahora.getTime();
}
