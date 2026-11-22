import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaDatosPlato, type PlatoCatalogo } from "../dominio/plato";
import type { RepositorioPlatos } from "../dominio/repositorio-platos";

export async function editarPlato(
  repositorio: RepositorioPlatos,
  id: string,
  entrada: unknown,
): Promise<PlatoCatalogo> {
  return repositorio.editar(id, validarEntradaDeUsuario(esquemaDatosPlato, entrada));
}
