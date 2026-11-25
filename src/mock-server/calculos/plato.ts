import {
  CANTIDAD_BASE_PLATO,
  KCAL_POR_GRAMO,
  type GuardarPlatoDto,
  type PlatoCatalogoDto,
  type TotalesPlatoDto,
  type UnidadPlatoDto,
} from "@/api";

export function calcularTotalesPlato(
  macros: Pick<GuardarPlatoDto, "proteinaG" | "carbohidratosG" | "grasaG">,
): TotalesPlatoDto {
  const proteinaKcal = Math.round(macros.proteinaG * KCAL_POR_GRAMO.proteina);
  const carbohidratosKcal = Math.round(macros.carbohidratosG * KCAL_POR_GRAMO.carbohidratos);
  const grasaKcal = Math.round(macros.grasaG * KCAL_POR_GRAMO.grasa);
  return {
    kcal: proteinaKcal + carbohidratosKcal + grasaKcal,
    proteinaG: macros.proteinaG,
    carbohidratosG: macros.carbohidratosG,
    grasaG: macros.grasaG,
    proteinaKcal,
    carbohidratosKcal,
    grasaKcal,
  };
}

export function construirPlatoCatalogo(
  id: string,
  codigo: string,
  entrada: GuardarPlatoDto,
  unidad: UnidadPlatoDto,
): PlatoCatalogoDto {
  return {
    id,
    codigo,
    nombre: entrada.nombre,
    categoria: entrada.categoria,
    servicio: "almuerzo",
    cantidadBase: CANTIDAD_BASE_PLATO,
    unidad,
    precioCentimos: entrada.precioCentimos,
    porcionFija: entrada.porcionFija ?? null,
    totales: calcularTotalesPlato(entrada),
  };
}

export function siguienteCodigoPlato(codigos: readonly string[]): string {
  const mayor = codigos.reduce((maximo, codigo) => Math.max(maximo, Number(codigo.slice(3))), 0);
  return `PLA${String(mayor + 1).padStart(3, "0")}`;
}
