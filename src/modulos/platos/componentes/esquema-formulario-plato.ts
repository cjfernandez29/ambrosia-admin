import { z } from "zod";
import { centimosASoles, solesACentimos } from "@/shared/utils/currency";
import {
  CATEGORIAS_PLATO,
  esquemaComponenteEntrada,
  esquemaIntercambio,
  MAXIMO_COMPONENTES,
  MAXIMO_INTERCAMBIOS,
  type DatosPlato,
  type PlatoCatalogo,
} from "../dominio/plato";

export const esquemaFormularioPlato = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre del plato.").max(80),
  categoria: z.enum(CATEGORIAS_PLATO, "Elige una categoría."),
  precio: z
    .string()
    .refine((texto) => (solesACentimos(texto) ?? 0) > 0, "Escribe un precio válido."),
  ingredientes: z.string().max(900, "Demasiados ingredientes."),
  alergenos: z.array(z.string()).max(12),
  componentes: z
    .array(esquemaComponenteEntrada)
    .min(1, "Agrega al menos un componente.")
    .max(MAXIMO_COMPONENTES),
  intercambios: z.array(esquemaIntercambio).max(MAXIMO_INTERCAMBIOS),
});

export type ValoresFormularioPlato = z.infer<typeof esquemaFormularioPlato>;

export const COMPONENTE_NUEVO = {
  nombre: "",
  gramos: 100,
  kcalPor100g: 0,
  proteinaPor100g: 0,
  carbohidratosPor100g: 0,
  grasaPor100g: 0,
} as const;

export const VALORES_PLATO_NUEVO: ValoresFormularioPlato = {
  nombre: "",
  categoria: "plato",
  precio: "",
  ingredientes: "",
  alergenos: [],
  componentes: [{ ...COMPONENTE_NUEVO }],
  intercambios: [],
};

export function aValoresFormulario(plato: PlatoCatalogo): ValoresFormularioPlato {
  return {
    nombre: plato.nombre,
    categoria: plato.categoria,
    precio: centimosASoles(plato.precioCentimos),
    ingredientes: plato.ingredientes.join(", "),
    alergenos: [...plato.alergenos],
    componentes: plato.componentes.map(
      ({ nombre, gramos, kcalPor100g, proteinaPor100g, carbohidratosPor100g, grasaPor100g }) => ({
        nombre,
        gramos,
        kcalPor100g,
        proteinaPor100g,
        carbohidratosPor100g,
        grasaPor100g,
      }),
    ),
    intercambios: plato.intercambios.map(({ de, a }) => ({ de, a })),
  };
}

export function aDatosPlato(valores: ValoresFormularioPlato): DatosPlato {
  return {
    nombre: valores.nombre,
    categoria: valores.categoria,
    precioCentimos: solesACentimos(valores.precio) ?? 0,
    ingredientes: valores.ingredientes
      .split(",")
      .map((ingrediente) => ingrediente.trim())
      .filter(Boolean),
    alergenos: valores.alergenos,
    componentes: valores.componentes,
    intercambios: valores.intercambios,
  };
}
