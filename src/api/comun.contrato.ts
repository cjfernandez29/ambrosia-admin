import { z } from "zod";

export const esquemaId = z.string().regex(/^[a-z0-9-]{1,64}$/);

export const esquemaFechaIso = z.iso.datetime({ offset: true });

export const esquemaDiaIso = z.iso.date();

export const esquemaCentimos = z.number().int().min(0);

export const esquemaKcal = z.number().int().min(0).max(10000);

export const GRAMOS_MAXIMOS = 5000;

export const esquemaGramos = z.number().int().min(0).max(GRAMOS_MAXIMOS);

export const TAMANO_PAGINA_POR_DEFECTO = 10;
export const TAMANO_PAGINA_MAXIMO = 50;

export const esquemaConsultaPagina = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  tamano: z.coerce
    .number()
    .int()
    .min(1)
    .max(TAMANO_PAGINA_MAXIMO)
    .default(TAMANO_PAGINA_POR_DEFECTO),
});

export type ConsultaPaginaDto = z.infer<typeof esquemaConsultaPagina>;

export function esquemaPaginaDe<T extends z.ZodType>(esquemaItem: T) {
  return z.object({
    items: z.array(esquemaItem).max(TAMANO_PAGINA_MAXIMO),
    total: z.number().int().min(0),
    pagina: z.number().int().min(1),
    tamano: z.number().int().min(1).max(TAMANO_PAGINA_MAXIMO),
  });
}

export interface PaginaDto<T> {
  items: T[];
  total: number;
  pagina: number;
  tamano: number;
}

export const ROLES_EQUIPO = ["administrador", "cocinero", "repartidor"] as const;

export const esquemaRolEquipoDto = z.enum(ROLES_EQUIPO);

export type RolEquipoDto = z.infer<typeof esquemaRolEquipoDto>;
