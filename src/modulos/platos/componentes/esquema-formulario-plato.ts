import { z } from "zod";
import { centimosASoles, solesACentimos } from "@/shared/utils/currency";
import {
  CANTIDAD_BASE,
  ID_CATEGORIA_PRINCIPAL,
  MAXIMO_PORCION_FIJA,
  MENSAJE_SUMA_MACROS,
  SERVICIOS_PLATO,
  esquemaGramosMacro,
  esquemaIdCategoria,
  sumaMacros,
  type DatosPlato,
  type MacrosPlato,
  type PlatoCatalogo,
} from "../dominio/plato";

const esquemaTextoGramos = z
  .string()
  .trim()
  .min(1, "Escribe los gramos.")
  .refine(
    (texto) => esquemaGramosMacro.safeParse(aNumero(texto)).success,
    "Entre 0 y 100, con un decimal.",
  );

export const esquemaFormularioPlato = z
  .object({
    nombre: z.string().trim().min(2, "Escribe el nombre del plato.").max(80),
    servicio: z.enum(SERVICIOS_PLATO, "Elige un servicio."),
    categoria: esquemaIdCategoria,
    proteina: esquemaTextoGramos,
    carbohidratos: esquemaTextoGramos,
    grasa: esquemaTextoGramos,
    precio: z
      .string()
      .refine((texto) => (solesACentimos(texto) ?? 0) > 0, "Escribe un precio válido."),
    porcion: z
      .string()
      .trim()
      .refine(
        (texto) => texto === "" || esPorcionValida(aNumero(texto)),
        "Entre 1 y 5000, sin decimales.",
      ),
  })
  .refine((valores) => sumaMacros(aMacros(valores)) <= CANTIDAD_BASE, {
    path: ["grasa"],
    message: MENSAJE_SUMA_MACROS,
  });

export type ValoresFormularioPlato = z.infer<typeof esquemaFormularioPlato>;

function esPorcionValida(numero: number): boolean {
  return Number.isInteger(numero) && numero >= 1 && numero <= MAXIMO_PORCION_FIJA;
}

export function aPorcionFija(texto: string): number | null {
  const numero = aNumero(texto);
  return esPorcionValida(numero) ? numero : null;
}

export function aNumero(texto: string): number {
  const limpio = texto.trim().replace(",", ".");
  if (!limpio) return Number.NaN;
  return Number(limpio);
}

interface TextosMacros {
  proteina: string;
  carbohidratos: string;
  grasa: string;
}

export function aMacros(valores: TextosMacros): MacrosPlato {
  const seguro = (texto: string) => {
    const numero = aNumero(texto);
    return Number.isFinite(numero) && numero >= 0 ? numero : 0;
  };
  return {
    proteinaG: seguro(valores.proteina),
    carbohidratosG: seguro(valores.carbohidratos),
    grasaG: seguro(valores.grasa),
  };
}

export const VALORES_PLATO_NUEVO: ValoresFormularioPlato = {
  nombre: "",
  servicio: "almuerzo",
  categoria: ID_CATEGORIA_PRINCIPAL,
  proteina: "0",
  carbohidratos: "0",
  grasa: "0",
  precio: "",
  porcion: "",
};

export function aValoresFormulario(plato: PlatoCatalogo): ValoresFormularioPlato {
  return {
    nombre: plato.nombre,
    servicio: plato.servicio,
    categoria: plato.categoria,
    proteina: String(plato.totales.proteinaG),
    carbohidratos: String(plato.totales.carbohidratosG),
    grasa: String(plato.totales.grasaG),
    precio: centimosASoles(plato.precioCentimos),
    porcion: plato.porcionFija === null ? "" : String(plato.porcionFija),
  };
}

export function aDatosPlato(valores: ValoresFormularioPlato): DatosPlato {
  return {
    nombre: valores.nombre,
    servicio: valores.servicio,
    categoria: valores.categoria,
    precioCentimos: solesACentimos(valores.precio) ?? 0,
    porcionFija: aPorcionFija(valores.porcion),
    ...aMacros(valores),
  };
}
