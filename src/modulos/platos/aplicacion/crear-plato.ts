import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaDatosPlato, type PlatoCatalogo } from "../dominio/plato";
import type { RepositorioPlatos } from "../dominio/repositorio-platos";

export async function crearPlato(
  repositorio: RepositorioPlatos,
  entrada: unknown,
): Promise<PlatoCatalogo> {
  return repositorio.crear(validarEntradaDeUsuario(esquemaDatosPlato, entrada));
}
