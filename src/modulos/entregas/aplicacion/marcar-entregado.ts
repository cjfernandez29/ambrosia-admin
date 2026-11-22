import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdEntrega, type EntregaResuelta } from "../dominio/entrega";
import type { RepositorioMisEntregas } from "../dominio/repositorio-mis-entregas";

export async function marcarEntregado(
  repositorio: RepositorioMisEntregas,
  pedidoId: unknown,
): Promise<EntregaResuelta> {
  return repositorio.marcarEntregado(validarEntradaDeUsuario(esquemaIdEntrega, pedidoId));
}
