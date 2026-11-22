import { z } from "zod";
import {
  esquemaConsultaPagina,
  esquemaFechaIso,
  esquemaId,
  esquemaRolEquipoDto,
} from "./comun.contrato";
import { LONGITUD_MAXIMA_CONTRASENA, esquemaCorreoEquipo } from "./sesion.contrato";

export const LONGITUD_MINIMA_CONTRASENA_NUEVA = 12;

const esquemaNombre = z.string().trim().min(2).max(80);
const esquemaContrasenaNueva = z
  .string()
  .min(LONGITUD_MINIMA_CONTRASENA_NUEVA)
  .max(LONGITUD_MAXIMA_CONTRASENA);

export const esquemaUsuarioEquipoDto = z.object({
  id: esquemaId,
  nombre: esquemaNombre,
  correo: z.email().max(254),
  rol: esquemaRolEquipoDto,
  activo: z.boolean(),
  creadoEn: esquemaFechaIso,
});

export const esquemaCrearUsuarioDto = z.object({
  nombre: esquemaNombre,
  correo: esquemaCorreoEquipo,
  contrasena: esquemaContrasenaNueva,
  rol: esquemaRolEquipoDto,
});

export const esquemaEditarUsuarioDto = z
  .object({
    nombre: esquemaNombre.optional(),
    correo: esquemaCorreoEquipo.optional(),
    contrasena: esquemaContrasenaNueva.optional(),
    rol: esquemaRolEquipoDto.optional(),
  })
  .refine((cambios) => Object.values(cambios).some((valor) => valor !== undefined), {
    message: "No hay cambios para guardar.",
  });

export const esquemaCambiarEstadoUsuarioDto = z.object({ activo: z.boolean() });

export const esquemaConsultaUsuariosDto = esquemaConsultaPagina.extend({
  q: z.string().trim().max(80).optional(),
});

export type UsuarioEquipoDto = z.infer<typeof esquemaUsuarioEquipoDto>;
export type CrearUsuarioDto = z.input<typeof esquemaCrearUsuarioDto>;
export type EditarUsuarioDto = z.input<typeof esquemaEditarUsuarioDto>;
export type CambiarEstadoUsuarioDto = z.infer<typeof esquemaCambiarEstadoUsuarioDto>;
export type ConsultaUsuariosDto = z.input<typeof esquemaConsultaUsuariosDto>;
