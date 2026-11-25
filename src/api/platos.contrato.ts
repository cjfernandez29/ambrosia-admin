import { z } from "zod";
import { esquemaConsultaPagina, esquemaId, esquemaKcal } from "./comun.contrato";

export const IDS_CATEGORIAS_BASE = ["plato", "carbohidrato", "ensalada", "bebida"] as const;
export const UNIDADES_PLATO = ["g", "ml"] as const;
export const CANTIDAD_BASE_PLATO = 100;
export const KCAL_POR_GRAMO = { proteina: 4, carbohidratos: 4, grasa: 9 } as const;
export const MAXIMO_CATEGORIAS = 30;
export const MAXIMO_PORCION_FIJA = 5000;

export const esquemaIdCategoriaPlatoDto = esquemaId;
export const esquemaUnidadPlatoDto = z.enum(UNIDADES_PLATO);

export const esquemaCategoriaPlatoDto = z.object({
  id: esquemaIdCategoriaPlatoDto,
  nombre: z.string().trim().min(2).max(40),
  unidad: esquemaUnidadPlatoDto,
  base: z.boolean(),
});

export const esquemaCrearCategoriaPlatoDto = z.object({
  nombre: z.string().trim().min(2).max(40),
  unidad: esquemaUnidadPlatoDto,
});

export const esquemaEditarCategoriaPlatoDto = esquemaCrearCategoriaPlatoDto;

export const esquemaPorcionFijaDto = z.number().int().min(1).max(MAXIMO_PORCION_FIJA).nullable();

const esquemaGramosMacro = z
  .number()
  .min(0)
  .max(CANTIDAD_BASE_PLATO)
  .refine((valor) => Number.isInteger(valor * 10));

export const esquemaGuardarPlatoDto = z
  .object({
    nombre: z.string().trim().min(2).max(80),
    servicio: z.literal("almuerzo"),
    categoria: esquemaIdCategoriaPlatoDto,
    precioCentimos: z.number().int().min(1).max(100000),
    porcionFija: esquemaPorcionFijaDto.default(null),
    proteinaG: esquemaGramosMacro,
    carbohidratosG: esquemaGramosMacro,
    grasaG: esquemaGramosMacro,
  })
  .refine(
    ({ proteinaG, carbohidratosG, grasaG }) =>
      proteinaG + carbohidratosG + grasaG <= CANTIDAD_BASE_PLATO,
    { path: ["grasaG"], message: "La suma de macros no puede pasar de 100 g." },
  );

export const esquemaTotalesPlatoDto = z.object({
  kcal: esquemaKcal,
  proteinaG: z.number().min(0).max(CANTIDAD_BASE_PLATO),
  carbohidratosG: z.number().min(0).max(CANTIDAD_BASE_PLATO),
  grasaG: z.number().min(0).max(CANTIDAD_BASE_PLATO),
  proteinaKcal: esquemaKcal,
  carbohidratosKcal: esquemaKcal,
  grasaKcal: esquemaKcal,
});

export const esquemaPlatoCatalogoDto = z.object({
  id: esquemaId,
  codigo: z.string().regex(/^PLA\d{3,}$/),
  nombre: z.string().trim().min(2).max(80),
  categoria: esquemaIdCategoriaPlatoDto,
  servicio: z.literal("almuerzo"),
  cantidadBase: z.literal(CANTIDAD_BASE_PLATO),
  unidad: esquemaUnidadPlatoDto,
  precioCentimos: z.number().int().min(1).max(100000),
  porcionFija: esquemaPorcionFijaDto.default(null),
  totales: esquemaTotalesPlatoDto,
});

export const esquemaSiguienteCodigoPlatoDto = z.object({
  codigo: z.string().regex(/^PLA\d{3,}$/),
});

export const esquemaConsultaPlatosDto = esquemaConsultaPagina.extend({
  categoria: esquemaIdCategoriaPlatoDto.optional(),
  q: z.string().trim().max(80).optional(),
});

export type IdCategoriaPlatoDto = z.infer<typeof esquemaIdCategoriaPlatoDto>;
export type UnidadPlatoDto = z.infer<typeof esquemaUnidadPlatoDto>;
export type CategoriaPlatoDto = z.infer<typeof esquemaCategoriaPlatoDto>;
export type CrearCategoriaPlatoDto = z.input<typeof esquemaCrearCategoriaPlatoDto>;
export type EditarCategoriaPlatoDto = z.input<typeof esquemaEditarCategoriaPlatoDto>;
export type TotalesPlatoDto = z.infer<typeof esquemaTotalesPlatoDto>;
export type GuardarPlatoDto = z.input<typeof esquemaGuardarPlatoDto>;
export type PlatoCatalogoDto = z.infer<typeof esquemaPlatoCatalogoDto>;
export type SiguienteCodigoPlatoDto = z.infer<typeof esquemaSiguienteCodigoPlatoDto>;
export type ConsultaPlatosDto = z.input<typeof esquemaConsultaPlatosDto>;
