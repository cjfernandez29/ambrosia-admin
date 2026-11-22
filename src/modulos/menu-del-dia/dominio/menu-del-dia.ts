import { z } from "zod";

export const IDS_SECCION_MENU = ["almuerzos", "carbohidratos", "ensaladas", "bebidas"] as const;

export type IdSeccionMenu = (typeof IDS_SECCION_MENU)[number];

export interface PlatoDelMenu {
  platoId: string;
  nombre: string;
  kcal: number;
  precioCentimos: number;
  activo: boolean;
}

export interface SeccionMenu {
  id: IdSeccionMenu;
  nombre: string;
  nota: string;
  categoria: "plato" | "carbohidrato" | "ensalada" | "bebida" | "postre";
  platos: PlatoDelMenu[];
}

export interface MenuDelDia {
  dia: string;
  secciones: SeccionMenu[];
}

export const esquemaIdSeccionMenu = z.enum(IDS_SECCION_MENU);
export const esquemaIdPlato = z.string().regex(/^[a-z0-9-]{1,64}$/);
export const esquemaDisponibilidad = z.boolean();

export function contarActivos(seccion: SeccionMenu): number {
  return seccion.platos.filter((plato) => plato.activo).length;
}

export function estaEnSeccion(seccion: SeccionMenu, platoId: string): boolean {
  return seccion.platos.some((plato) => plato.platoId === platoId);
}
