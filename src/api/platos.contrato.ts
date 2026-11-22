import { z } from "zod";
import { esquemaConsultaPagina, esquemaId, esquemaKcal } from "./comun.contrato";

export const CATEGORIAS_PLATO = ["plato", "carbohidrato", "ensalada", "bebida", "postre"] as const;
export const UNIDADES_PLATO = ["g", "ml"] as const;
export const MAXIMO_COMPONENTES = 20;
export const MAXIMO_INTERCAMBIOS = 20;
export const MAXIMO_INGREDIENTES = 30;
export const MAXIMO_ALERGENOS = 12;
export const GRAMOS_MAXIMOS_COMPONENTE = 2000;
export const KCAL_CLIENTE_MINIMAS = 200;
export const KCAL_CLIENTE_MAXIMAS = 2500;

export const esquemaCategoriaPlatoDto = z.enum(CATEGORIAS_PLATO);

const esquemaTextoCorto = z.string().trim().min(1).max(60);
const esquemaNutrientePor100g = z.number().min(0).max(100);

export const esquemaComponenteEntradaDto = z.object({
  nombre: z.string().trim().min(2).max(60),
  gramos: z.number().int().min(1).max(GRAMOS_MAXIMOS_COMPONENTE),
  kcalPor100g: z.number().min(0).max(900),
  proteinaPor100g: esquemaNutrientePor100g,
  carbohidratosPor100g: esquemaNutrientePor100g,
  grasaPor100g: esquemaNutrientePor100g,
});

export const esquemaComponenteDto = esquemaComponenteEntradaDto.extend({
  kcal: esquemaKcal,
  proteinaG: z.number().int().min(0).max(5000),
  carbohidratosG: z.number().int().min(0).max(5000),
  grasaG: z.number().int().min(0).max(5000),
});

export const esquemaIntercambioDto = z.object({
  de: esquemaTextoCorto,
  a: esquemaTextoCorto,
});

export const esquemaTotalesPlatoDto = z.object({
  kcal: esquemaKcal,
  proteinaG: z.number().int().min(0).max(10000),
  carbohidratosG: z.number().int().min(0).max(10000),
  grasaG: z.number().int().min(0).max(10000),
});

const esquemaListaTexto = (maximo: number) => z.array(esquemaTextoCorto).max(maximo).default([]);

export const esquemaGuardarPlatoDto = z
  .object({
    nombre: z.string().trim().min(2).max(80),
    categoria: esquemaCategoriaPlatoDto,
    precioCentimos: z.number().int().min(1).max(100000),
    ingredientes: esquemaListaTexto(MAXIMO_INGREDIENTES),
    alergenos: esquemaListaTexto(MAXIMO_ALERGENOS),
    componentes: z.array(esquemaComponenteEntradaDto).min(1).max(MAXIMO_COMPONENTES),
    intercambios: z.array(esquemaIntercambioDto).max(MAXIMO_INTERCAMBIOS).default([]),
  })
  .superRefine((plato, contexto) => {
    const nombres = new Set(plato.componentes.map(({ nombre }) => nombre.toLowerCase()));
    if (nombres.size !== plato.componentes.length) {
      contexto.addIssue({
        code: "custom",
        path: ["componentes"],
        message: "Hay componentes repetidos.",
      });
    }
    plato.intercambios.forEach((intercambio, indice) => {
      if (!nombres.has(intercambio.de.toLowerCase())) {
        contexto.addIssue({
          code: "custom",
          path: ["intercambios", indice, "de"],
          message: "El componente a cambiar no existe en el plato.",
        });
      }
    });
  });

export const esquemaPlatoCatalogoDto = z.object({
  id: esquemaId,
  codigo: z.string().regex(/^PLA\d{3,}$/),
  nombre: z.string().trim().min(2).max(80),
  categoria: esquemaCategoriaPlatoDto,
  servicio: z.literal("almuerzo"),
  cantidadBase: z.number().int().min(0).max(20000),
  unidad: z.enum(UNIDADES_PLATO),
  precioCentimos: z.number().int().min(1).max(100000),
  ingredientes: z.array(esquemaTextoCorto).max(MAXIMO_INGREDIENTES),
  alergenos: z.array(esquemaTextoCorto).max(MAXIMO_ALERGENOS),
  componentes: z.array(esquemaComponenteDto).min(1).max(MAXIMO_COMPONENTES),
  intercambios: z.array(esquemaIntercambioDto).max(MAXIMO_INTERCAMBIOS),
  totales: esquemaTotalesPlatoDto,
});

export const esquemaConsultaPlatosDto = esquemaConsultaPagina.extend({
  categoria: esquemaCategoriaPlatoDto.optional(),
  q: z.string().trim().max(80).optional(),
});

export const esquemaPrevisualizarPlatoDto = z.object({
  kcalCliente: z.number().int().min(KCAL_CLIENTE_MINIMAS).max(KCAL_CLIENTE_MAXIMAS),
  kcalBebida: z.number().int().min(0).max(1000).default(0),
  componentes: z.array(esquemaComponenteEntradaDto).min(1).max(MAXIMO_COMPONENTES),
});

export const esquemaPorcionClienteDto = z.object({
  kcalCliente: z.number().int(),
  kcalBebida: z.number().int(),
  componentes: z.array(z.object({ nombre: z.string(), gramos: z.number().int().min(0) })),
});

export const esquemaPreviaPlatoDto = z.object({
  componentes: z.array(esquemaComponenteDto),
  totales: esquemaTotalesPlatoDto,
  porcion: esquemaPorcionClienteDto,
});

export type CategoriaPlatoDto = z.infer<typeof esquemaCategoriaPlatoDto>;
export type ComponenteEntradaDto = z.infer<typeof esquemaComponenteEntradaDto>;
export type ComponenteDto = z.infer<typeof esquemaComponenteDto>;
export type IntercambioDto = z.infer<typeof esquemaIntercambioDto>;
export type TotalesPlatoDto = z.infer<typeof esquemaTotalesPlatoDto>;
export type GuardarPlatoDto = z.input<typeof esquemaGuardarPlatoDto>;
export type PlatoCatalogoDto = z.infer<typeof esquemaPlatoCatalogoDto>;
export type ConsultaPlatosDto = z.input<typeof esquemaConsultaPlatosDto>;
export type PrevisualizarPlatoDto = z.input<typeof esquemaPrevisualizarPlatoDto>;
export type PorcionClienteDto = z.infer<typeof esquemaPorcionClienteDto>;
export type PreviaPlatoDto = z.infer<typeof esquemaPreviaPlatoDto>;
