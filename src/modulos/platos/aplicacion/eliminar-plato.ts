import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdPlato } from "../dominio/plato";
import type { RepositorioPlatos } from "../dominio/repositorio-platos";

export async function eliminarPlato(repositorio: RepositorioPlatos, id: unknown): Promise<void> {
  return repositorio.eliminar(validarEntradaDeUsuario(esquemaIdPlato, id));
}
