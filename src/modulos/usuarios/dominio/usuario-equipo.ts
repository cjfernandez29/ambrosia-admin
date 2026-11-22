import { z } from "zod";

export const ROLES = ["administrador", "cocinero", "repartidor"] as const;
export const LONGITUD_MINIMA_CONTRASENA = 12;
export const LONGITUD_MAXIMA_CONTRASENA = 128;
export const TAMANO_PAGINA_USUARIOS = 10;

export type Rol = (typeof ROLES)[number];

export interface UsuarioEquipo {
  id: string;
  nombre: string;
  correo: string;
  rol: Rol;
  activo: boolean;
  creadoEn: string;
}

export interface FiltroUsuarios {
  q?: string;
  pagina: number;
}

const esquemaNombre = z
  .string()
  .trim()
  .min(2, "Escribe el nombre completo.")
  .max(80, "El nombre es demasiado largo.");
const esquemaCorreo = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "El correo es demasiado largo.")
  .pipe(z.email("Escribe un correo válido."));
const esquemaContrasenaNueva = z
  .string()
  .min(LONGITUD_MINIMA_CONTRASENA, "Usa al menos 12 caracteres.")
  .max(LONGITUD_MAXIMA_CONTRASENA, "La contraseña es demasiado larga.");
const esquemaRol = z.enum(ROLES, "Elige un rol.");

export const esquemaNuevoUsuario = z.object({
  nombre: esquemaNombre,
  correo: esquemaCorreo,
  contrasena: esquemaContrasenaNueva,
  rol: esquemaRol,
});

export const esquemaCambiosUsuario = z
  .object({
    nombre: esquemaNombre.optional(),
    correo: esquemaCorreo.optional(),
    contrasena: esquemaContrasenaNueva.optional(),
    rol: esquemaRol.optional(),
  })
  .refine((cambios) => Object.values(cambios).some((valor) => valor !== undefined), {
    message: "No hay cambios para guardar.",
  });

export const esquemaIdUsuario = z.string().regex(/^[a-z0-9-]{1,64}$/, "Usuario no válido.");
export const esquemaActivo = z.boolean();

export type NuevoUsuario = z.infer<typeof esquemaNuevoUsuario>;
export type CambiosUsuario = z.infer<typeof esquemaCambiosUsuario>;

export function contarAdministradoresActivos(usuarios: readonly UsuarioEquipo[]): number {
  return usuarios.filter((usuario) => usuario.rol === "administrador" && usuario.activo).length;
}
