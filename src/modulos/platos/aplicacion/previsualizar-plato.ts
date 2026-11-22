import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaDatosPrevia, type PreviaPlato } from "../dominio/plato";
import type { RepositorioPlatos } from "../dominio/repositorio-platos";

export async function previsualizarPlato(
  repositorio: RepositorioPlatos,
  entrada: unknown,
): Promise<PreviaPlato> {
  return repositorio.previsualizar(validarEntradaDeUsuario(esquemaDatosPrevia, entrada));
}
