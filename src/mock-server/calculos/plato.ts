import type {
  ComponenteDto,
  ComponenteEntradaDto,
  GuardarPlatoDto,
  PlatoCatalogoDto,
  PorcionClienteDto,
  TotalesPlatoDto,
} from "@/api";

export function calcularComponente(entrada: ComponenteEntradaDto): ComponenteDto {
  const factor = entrada.gramos / 100;
  return {
    ...entrada,
    kcal: Math.round(entrada.kcalPor100g * factor),
    proteinaG: Math.round(entrada.proteinaPor100g * factor),
    carbohidratosG: Math.round(entrada.carbohidratosPor100g * factor),
    grasaG: Math.round(entrada.grasaPor100g * factor),
  };
}

export function calcularTotales(componentes: readonly ComponenteDto[]): TotalesPlatoDto {
  return componentes.reduce<TotalesPlatoDto>(
    (total, componente) => ({
      kcal: total.kcal + componente.kcal,
      proteinaG: total.proteinaG + componente.proteinaG,
      carbohidratosG: total.carbohidratosG + componente.carbohidratosG,
      grasaG: total.grasaG + componente.grasaG,
    }),
    { kcal: 0, proteinaG: 0, carbohidratosG: 0, grasaG: 0 },
  );
}

export function calcularPorcionEnGramos(
  componentes: readonly ComponenteDto[],
  kcalCliente: number,
  kcalBebida: number,
): PorcionClienteDto {
  const totales = calcularTotales(componentes);
  const objetivo = Math.max(kcalCliente - kcalBebida, 0);
  const factor = totales.kcal > 0 ? objetivo / totales.kcal : 1;
  return {
    kcalCliente,
    kcalBebida,
    componentes: componentes.map(({ nombre, gramos }) => ({
      nombre,
      gramos: Math.max(Math.round(gramos * factor), 0),
    })),
  };
}

export function construirPlatoCatalogo(
  id: string,
  codigo: string,
  entrada: GuardarPlatoDto,
): PlatoCatalogoDto {
  const componentes = entrada.componentes.map(calcularComponente);
  return {
    id,
    codigo,
    nombre: entrada.nombre,
    categoria: entrada.categoria,
    servicio: "almuerzo",
    cantidadBase: componentes.reduce((suma, { gramos }) => suma + gramos, 0),
    unidad: entrada.categoria === "bebida" ? "ml" : "g",
    precioCentimos: entrada.precioCentimos,
    ingredientes: entrada.ingredientes ?? [],
    alergenos: entrada.alergenos ?? [],
    componentes,
    intercambios: entrada.intercambios ?? [],
    totales: calcularTotales(componentes),
  };
}

export function siguienteCodigoPlato(codigos: readonly string[]): string {
  const mayor = codigos.reduce((maximo, codigo) => Math.max(maximo, Number(codigo.slice(3))), 0);
  return `PLA${String(mayor + 1).padStart(3, "0")}`;
}
