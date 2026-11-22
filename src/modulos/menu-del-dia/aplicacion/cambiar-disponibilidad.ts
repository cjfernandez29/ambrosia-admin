import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import {
  esquemaDisponibilidad,
  esquemaIdPlato,
  esquemaIdSeccionMenu,
  type MenuDelDia,
} from "../dominio/menu-del-dia";
import type { RepositorioMenuDelDia } from "../dominio/repositorio-menu-del-dia";

export async function cambiarDisponibilidad(
  repositorio: RepositorioMenuDelDia,
  seccion: unknown,
  platoId: unknown,
  activo: unknown,
): Promise<MenuDelDia> {
  return repositorio.cambiarDisponibilidad(
    validarEntradaDeUsuario(esquemaIdSeccionMenu, seccion),
    validarEntradaDeUsuario(esquemaIdPlato, platoId),
    validarEntradaDeUsuario(esquemaDisponibilidad, activo),
  );
}
