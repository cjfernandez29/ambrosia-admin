import { z } from "zod";

export type IdSeccionMenu = string;

export interface PlatoDelMenu {
  platoId: string;
  nombre: string;
  kcal: number;
  precioCentimos: number;
  porcionFija: number | null;
  activo: boolean;
}

export interface SeccionMenu {
  id: IdSeccionMenu;
  nombre: string;
  nota: string;
  categoria: string;
  unidad: "g" | "ml";
  platos: PlatoDelMenu[];
}

export interface MenuDelDia {
  dia: string;
  secciones: SeccionMenu[];
}

export const esquemaIdSeccionMenu = z.string().regex(/^[a-z0-9-]{1,64}$/);
export const esquemaIdPlato = z.string().regex(/^[a-z0-9-]{1,64}$/);
export const esquemaDisponibilidad = z.boolean();

export const CANTIDAD_BASE_MENU = 100;

export function cantidadDe(plato: Pick<PlatoDelMenu, "porcionFija">): number {
  return plato.porcionFija ?? CANTIDAD_BASE_MENU;
}

export function contarActivos(seccion: SeccionMenu): number {
  return seccion.platos.filter((plato) => plato.activo).length;
}

export function estaEnSeccion(seccion: SeccionMenu, platoId: string): boolean {
  return seccion.platos.some((plato) => plato.platoId === platoId);
}

export function conDisponibilidad(
  menu: MenuDelDia,
  seccionId: IdSeccionMenu,
  platoId: string,
  activo: boolean,
): MenuDelDia {
  return {
    ...menu,
    secciones: menu.secciones.map((seccion) =>
      seccion.id === seccionId
        ? {
            ...seccion,
            platos: seccion.platos.map((plato) =>
              plato.platoId === platoId ? { ...plato, activo } : plato,
            ),
          }
        : seccion,
    ),
  };
}
