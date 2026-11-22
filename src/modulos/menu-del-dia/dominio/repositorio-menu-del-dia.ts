import type { IdSeccionMenu, MenuDelDia } from "./menu-del-dia";

export interface RepositorioMenuDelDia {
  obtener(): Promise<MenuDelDia>;
  agregarPlato(seccion: IdSeccionMenu, platoId: string): Promise<MenuDelDia>;
  quitarPlato(seccion: IdSeccionMenu, platoId: string): Promise<MenuDelDia>;
  cambiarDisponibilidad(
    seccion: IdSeccionMenu,
    platoId: string,
    activo: boolean,
  ): Promise<MenuDelDia>;
}
