import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdPedido, type PedidoCocina } from "../dominio/pedido-cocina";
import type { RepositorioCocina } from "../dominio/repositorio-cocina";

export async function marcarPedidoListo(
  repositorio: RepositorioCocina,
  id: unknown,
): Promise<PedidoCocina> {
  return repositorio.marcarListo(validarEntradaDeUsuario(esquemaIdPedido, id));
}
