import { z } from "zod";

export const CANTIDAD_BASE = 100;
export const KCAL_POR_GRAMO = { proteina: 4, carbohidratos: 4, grasa: 9 } as const;
export const UNIDADES_PLATO = ["g", "ml"] as const;
export const SERVICIOS_PLATO = ["almuerzo"] as const;
export const ID_CATEGORIA_PRINCIPAL = "plato";
export const MAXIMO_PORCION_FIJA = 5000;

export type UnidadPlato = (typeof UNIDADES_PLATO)[number];
export type ServicioPlato = (typeof SERVICIOS_PLATO)[number];

export interface CategoriaPlato {
  id: string;
  nombre: string;
  unidad: UnidadPlato;
  base: boolean;
}

export interface MacrosPlato {
  proteinaG: number;
  carbohidratosG: number;
  grasaG: number;
}

export interface TotalesNutricionales extends MacrosPlato {
  kcal: number;
  proteinaKcal: number;
  carbohidratosKcal: number;
  grasaKcal: number;
}

export interface PlatoCatalogo {
  id: string;
  codigo: string;
  nombre: string;
  categoria: string;
  servicio: ServicioPlato;
  cantidadBase: number;
  unidad: UnidadPlato;
  precioCentimos: number;
  porcionFija: number | null;
  totales: TotalesNutricionales;
}

export interface FiltroPlatos {
  categoria?: string;
  q?: string;
  pagina: number;
  tamano?: number;
}

export const esquemaIdPlato = z.string().regex(/^[a-z0-9-]{1,64}$/);

export const esquemaIdCategoria = z
  .string("Elige una categoría.")
  .regex(/^[a-z0-9-]{1,64}$/, "Elige una categoría.");

export const esquemaGramosMacro = z
  .number("Escribe un número.")
  .min(0, "No puede ser negativo.")
  .max(CANTIDAD_BASE, "Máximo 100.")
  .refine((valor) => Number.isInteger(Math.round(valor * 1000) / 100), "Usa máximo un decimal.");

export function sumaMacros(macros: MacrosPlato): number {
  return Math.round((macros.proteinaG + macros.carbohidratosG + macros.grasaG) * 10) / 10;
}

export const MENSAJE_SUMA_MACROS = "La suma de macros no puede pasar de 100.";

export const esquemaDatosPlato = z
  .object({
    nombre: z.string().trim().min(2, "Escribe el nombre del plato.").max(80),
    servicio: z.enum(SERVICIOS_PLATO, "Elige un servicio."),
    categoria: esquemaIdCategoria,
    precioCentimos: z
      .number("Escribe un precio válido.")
      .int()
      .min(1, "El precio debe ser mayor que 0.")
      .max(100000),
    porcionFija: z
      .number("Escribe una porción válida.")
      .int("Usa gramos enteros.")
      .min(1, "La porción debe ser mayor que 0.")
      .max(MAXIMO_PORCION_FIJA, "Máximo 5000.")
      .nullable(),
    proteinaG: esquemaGramosMacro,
    carbohidratosG: esquemaGramosMacro,
    grasaG: esquemaGramosMacro,
  })
  .refine((datos) => sumaMacros(datos) <= CANTIDAD_BASE, {
    path: ["grasaG"],
    message: MENSAJE_SUMA_MACROS,
  });

export type DatosPlato = z.infer<typeof esquemaDatosPlato>;

export const esquemaDatosCategoria = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "Escribe el nombre de la categoría.")
    .max(40, "Máximo 40 caracteres."),
  unidad: z.enum(UNIDADES_PLATO, "Elige la unidad."),
});

export type DatosCategoria = z.infer<typeof esquemaDatosCategoria>;

export function calcularKcalMacros(macros: MacrosPlato): TotalesNutricionales {
  const proteinaKcal = Math.round(macros.proteinaG * KCAL_POR_GRAMO.proteina);
  const carbohidratosKcal = Math.round(macros.carbohidratosG * KCAL_POR_GRAMO.carbohidratos);
  const grasaKcal = Math.round(macros.grasaG * KCAL_POR_GRAMO.grasa);
  return {
    ...macros,
    proteinaKcal,
    carbohidratosKcal,
    grasaKcal,
    kcal: proteinaKcal + carbohidratosKcal + grasaKcal,
  };
}

export function etiquetaCantidad(plato: Pick<PlatoCatalogo, "unidad" | "porcionFija">): string {
  return `${plato.porcionFija ?? CANTIDAD_BASE} ${plato.unidad}`;
}

export function unidadDeCategoria(categorias: readonly CategoriaPlato[], id: string): UnidadPlato {
  return categorias.find((categoria) => categoria.id === id)?.unidad ?? "g";
}
