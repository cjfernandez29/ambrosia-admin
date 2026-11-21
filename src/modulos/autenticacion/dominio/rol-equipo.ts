import { z } from "zod";

export const ROLES_EQUIPO = ["administrador", "cocinero", "repartidor"] as const;

export type RolEquipo = (typeof ROLES_EQUIPO)[number];

export const esquemaRolEquipo = z.enum(ROLES_EQUIPO);
