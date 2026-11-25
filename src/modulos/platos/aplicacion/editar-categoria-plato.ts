import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaDatosCategoria, esquemaIdCategoria, type CategoriaPlato } from "../dominio/plato";
import type { RepositorioCategoriasPlato } from "../dominio/repositorio-categorias-plato";

export async function editarCategoriaPlato(
  repositorio: RepositorioCategoriasPlato,
  id: unknown,
  entrada: unknown,
): Promise<CategoriaPlato> {
  return repositorio.editar(
    validarEntradaDeUsuario(esquemaIdCategoria, id),
    validarEntradaDeUsuario(esquemaDatosCategoria, entrada),
  );
}
