import type { CategoriaPlatoDto } from "@/api";

export interface InfoSeccionMenu {
  nombre: string;
  nota: string;
}

export const NOTAS_SECCIONES_BASE: Readonly<Record<string, string>> = Object.freeze({
  plato: "Platos de fondo y cremas que se ofrecen hoy. Precio por 100 g.",
  carbohidrato: "Acompañamientos que el cliente combina con su plato. Precio por 100 g.",
  ensalada: "Mediana 150 g o grande 300 g. Precio por porción.",
  bebida: "Bebidas endulzadas con stevia. Precio por 100 ml.",
});

export function infoSeccionMenu(categoria: CategoriaPlatoDto): InfoSeccionMenu {
  return {
    nombre: categoria.nombre,
    nota:
      NOTAS_SECCIONES_BASE[categoria.id] ??
      `Platos de ${categoria.nombre.toLowerCase()} que se ofrecen hoy. Precio por 100 ${categoria.unidad}.`,
  };
}
