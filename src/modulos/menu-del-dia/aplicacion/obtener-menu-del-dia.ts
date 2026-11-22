import type { MenuDelDia } from "../dominio/menu-del-dia";
import type { RepositorioMenuDelDia } from "../dominio/repositorio-menu-del-dia";

export async function obtenerMenuDelDia(repositorio: RepositorioMenuDelDia): Promise<MenuDelDia> {
  return repositorio.obtener();
}
