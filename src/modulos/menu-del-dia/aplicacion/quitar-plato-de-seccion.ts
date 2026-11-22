import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdPlato, esquemaIdSeccionMenu, type MenuDelDia } from "../dominio/menu-del-dia";
import type { RepositorioMenuDelDia } from "../dominio/repositorio-menu-del-dia";

export async function quitarPlatoDeSeccion(
  repositorio: RepositorioMenuDelDia,
  seccion: unknown,
  platoId: unknown,
): Promise<MenuDelDia> {
  return repositorio.quitarPlato(
    validarEntradaDeUsuario(esquemaIdSeccionMenu, seccion),
    validarEntradaDeUsuario(esquemaIdPlato, platoId),
  );
}
