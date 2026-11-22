import { z } from "zod";
import { esquemaDiaIso, esquemaId, esquemaKcal } from "./comun.contrato";
import { esquemaCategoriaPlatoDto } from "./platos.contrato";

export const SECCIONES_MENU = ["almuerzos", "carbohidratos", "ensaladas", "bebidas"] as const;
export const MAXIMO_PLATOS_POR_SECCION = 30;

export const esquemaSeccionMenuIdDto = z.enum(SECCIONES_MENU);

export const esquemaPlatoDelMenuDto = z.object({
  platoId: esquemaId,
  nombre: z.string().min(1).max(80),
  kcal: esquemaKcal,
  precioCentimos: z.number().int().min(0),
  activo: z.boolean(),
});

export const esquemaSeccionMenuDto = z.object({
  id: esquemaSeccionMenuIdDto,
  nombre: z.string().min(1).max(60),
  nota: z.string().max(160),
  categoria: esquemaCategoriaPlatoDto,
  platos: z.array(esquemaPlatoDelMenuDto).max(MAXIMO_PLATOS_POR_SECCION),
});

export const esquemaMenuDelDiaAdminDto = z.object({
  dia: esquemaDiaIso,
  secciones: z.array(esquemaSeccionMenuDto).length(SECCIONES_MENU.length),
});

export const esquemaConsultaMenuDelDiaDto = z.object({ dia: esquemaDiaIso.optional() });

export const esquemaAgregarPlatoMenuDto = z.object({
  platoId: esquemaId,
  dia: esquemaDiaIso.optional(),
});

export const esquemaCambiarDisponibilidadDto = z.object({
  activo: z.boolean(),
  dia: esquemaDiaIso.optional(),
});

export type SeccionMenuIdDto = z.infer<typeof esquemaSeccionMenuIdDto>;
export type PlatoDelMenuDto = z.infer<typeof esquemaPlatoDelMenuDto>;
export type SeccionMenuDto = z.infer<typeof esquemaSeccionMenuDto>;
export type MenuDelDiaAdminDto = z.infer<typeof esquemaMenuDelDiaAdminDto>;
export type AgregarPlatoMenuDto = z.input<typeof esquemaAgregarPlatoMenuDto>;
export type CambiarDisponibilidadDto = z.input<typeof esquemaCambiarDisponibilidadDto>;
