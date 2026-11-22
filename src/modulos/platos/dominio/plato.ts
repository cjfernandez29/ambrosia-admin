import { z } from "zod";

export const CATEGORIAS_PLATO = ["plato", "carbohidrato", "ensalada", "bebida", "postre"] as const;
export const ALERGENOS_COMUNES = [
  "Gluten",
  "Lácteos",
  "Huevo",
  "Pescado",
  "Mariscos",
  "Frutos secos",
  "Maní",
  "Soya",
  "Sésamo",
] as const;

export const GRAMOS_MAXIMOS_COMPONENTE = 2000;
export const KCAL_CLIENTE_REFERENCIA = 600;
export const MAXIMO_COMPONENTES = 20;
export const MAXIMO_INTERCAMBIOS = 20;
export const ESPERA_PREVIA_MS = 300;

export type CategoriaPlato = (typeof CATEGORIAS_PLATO)[number];

export interface ComponenteEntrada {
  nombre: string;
  gramos: number;
  kcalPor100g: number;
  proteinaPor100g: number;
  carbohidratosPor100g: number;
  grasaPor100g: number;
}

export interface Componente extends ComponenteEntrada {
  kcal: number;
  proteinaG: number;
  carbohidratosG: number;
  grasaG: number;
}

export interface Intercambio {
  de: string;
  a: string;
}

export interface TotalesNutricionales {
  kcal: number;
  proteinaG: number;
  carbohidratosG: number;
  grasaG: number;
}

export interface PlatoCatalogo {
  id: string;
  codigo: string;
  nombre: string;
  categoria: CategoriaPlato;
  servicio: "almuerzo";
  cantidadBase: number;
  unidad: "g" | "ml";
  precioCentimos: number;
  ingredientes: string[];
  alergenos: string[];
  componentes: Componente[];
  intercambios: Intercambio[];
  totales: TotalesNutricionales;
}

export interface PorcionCliente {
  kcalCliente: number;
  kcalBebida: number;
  componentes: { nombre: string; gramos: number }[];
}

export interface PreviaPlato {
  componentes: Componente[];
  totales: TotalesNutricionales;
  porcion: PorcionCliente;
}

export interface FiltroPlatos {
  categoria?: CategoriaPlato;
  q?: string;
  pagina: number;
  tamano?: number;
}

const esquemaNutriente = z
  .number("Escribe un número.")
  .min(0, "No puede ser negativo.")
  .max(100, "Máximo 100 g por 100 g.");

export const esquemaComponenteEntrada = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre.").max(60),
  gramos: z
    .number("Escribe los gramos.")
    .int("Usa gramos enteros.")
    .min(1, "Mínimo 1 g.")
    .max(GRAMOS_MAXIMOS_COMPONENTE, "Máximo 2000 g."),
  kcalPor100g: z
    .number("Escribe un número.")
    .min(0, "No puede ser negativo.")
    .max(900, "Máximo 900."),
  proteinaPor100g: esquemaNutriente,
  carbohidratosPor100g: esquemaNutriente,
  grasaPor100g: esquemaNutriente,
}) satisfies z.ZodType<ComponenteEntrada>;

export const esquemaIntercambio = z.object({
  de: z.string().trim().min(1, "Elige el componente."),
  a: z.string().trim().min(2, "Escribe el reemplazo.").max(60),
}) satisfies z.ZodType<Intercambio>;

const esquemaTextoLista = z.string().trim().min(1).max(60);

export const esquemaDatosPlato = z
  .object({
    nombre: z.string().trim().min(2, "Escribe el nombre del plato.").max(80),
    categoria: z.enum(CATEGORIAS_PLATO, "Elige una categoría."),
    precioCentimos: z
      .number("Escribe un precio válido.")
      .int()
      .min(1, "El precio debe ser mayor que 0.")
      .max(100000),
    ingredientes: z.array(esquemaTextoLista).max(30),
    alergenos: z.array(esquemaTextoLista).max(12),
    componentes: z
      .array(esquemaComponenteEntrada)
      .min(1, "Agrega al menos un componente.")
      .max(MAXIMO_COMPONENTES),
    intercambios: z.array(esquemaIntercambio).max(MAXIMO_INTERCAMBIOS),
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

export type DatosPlato = z.infer<typeof esquemaDatosPlato>;

export const esquemaDatosPrevia = z.object({
  kcalCliente: z.number().int().min(200).max(2500),
  kcalBebida: z.number().int().min(0).max(1000),
  componentes: z.array(esquemaComponenteEntrada).min(1).max(MAXIMO_COMPONENTES),
});

export type DatosPrevia = z.infer<typeof esquemaDatosPrevia>;

export function etiquetaCantidad(plato: Pick<PlatoCatalogo, "cantidadBase" | "unidad">): string {
  return `${plato.cantidadBase} ${plato.unidad}`;
}
