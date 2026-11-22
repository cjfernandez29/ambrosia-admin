import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdEntrega, type EntregaResuelta } from "../dominio/entrega";
import type { RepositorioEntregas } from "../dominio/repositorio-entregas";

export async function registrarEntregaDirecta(
  repositorio: RepositorioEntregas,
  pedidoId: unknown,
): Promise<EntregaResuelta> {
  return repositorio.entregaDirecta(validarEntradaDeUsuario(esquemaIdEntrega, pedidoId));
}
