import { z } from "zod";
import { esquemaRolEquipo, type RolEquipo } from "./rol-equipo";

export interface UsuarioSesion {
  id: string;
  nombre: string;
  correo: string;
  rol: RolEquipo;
  iniciales: string;
}

export const esquemaUsuarioSesion = z.object({
  id: z.string().trim().min(1).max(64),
  nombre: z.string().trim().min(2).max(80),
  correo: z.email().max(254),
  rol: esquemaRolEquipo,
  iniciales: z.string().min(1).max(2),
}) satisfies z.ZodType<UsuarioSesion>;
