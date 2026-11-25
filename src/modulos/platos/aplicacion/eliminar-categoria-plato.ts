import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdCategoria } from "../dominio/plato";
import type { RepositorioCategoriasPlato } from "../dominio/repositorio-categorias-plato";

export async function eliminarCategoriaPlato(
  repositorio: RepositorioCategoriasPlato,
  id: unknown,
): Promise<void> {
  return repositorio.eliminar(validarEntradaDeUsuario(esquemaIdCategoria, id));
}
