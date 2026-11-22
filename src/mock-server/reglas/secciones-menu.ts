import type { CategoriaPlatoDto, SeccionMenuIdDto } from "@/api";

export interface InfoSeccionMenu {
  nombre: string;
  nota: string;
  categoria: CategoriaPlatoDto;
}

export const INFO_SECCIONES_MENU: Readonly<Record<SeccionMenuIdDto, InfoSeccionMenu>> =
  Object.freeze({
    almuerzos: {
      nombre: "Menús - Almuerzos",
      nota: "Platos de fondo y cremas que se ofrecen hoy.",
      categoria: "plato",
    },
    carbohidratos: {
      nombre: "Carbohidratos",
      nota: "Acompañamientos que el cliente combina con su plato.",
      categoria: "carbohidrato",
    },
    ensaladas: {
      nombre: "Ensaladas",
      nota: "Ensaladas frescas de la porción del día.",
      categoria: "ensalada",
    },
    bebidas: {
      nombre: "Bebidas naturales · con stevia",
      nota: "Bebidas de 250 ml endulzadas con stevia.",
      categoria: "bebida",
    },
  });
