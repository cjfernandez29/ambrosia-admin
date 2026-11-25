import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaDatosCategoria, type CategoriaPlato } from "../dominio/plato";
import type { RepositorioCategoriasPlato } from "../dominio/repositorio-categorias-plato";

export async function crearCategoriaPlato(
  repositorio: RepositorioCategoriasPlato,
  entrada: unknown,
): Promise<CategoriaPlato> {
  return repositorio.crear(validarEntradaDeUsuario(esquemaDatosCategoria, entrada));
}
