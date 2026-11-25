import type { CategoriaPlato } from "../dominio/plato";
import type { RepositorioCategoriasPlato } from "../dominio/repositorio-categorias-plato";

export async function listarCategoriasPlato(
  repositorio: RepositorioCategoriasPlato,
): Promise<CategoriaPlato[]> {
  return repositorio.listar();
}
