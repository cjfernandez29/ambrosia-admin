import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdPedido, type PedidoCocina } from "../dominio/pedido-cocina";
import type { RepositorioCocina } from "../dominio/repositorio-cocina";

export async function empezarPedido(
  repositorio: RepositorioCocina,
  id: unknown,
): Promise<PedidoCocina> {
  return repositorio.empezar(validarEntradaDeUsuario(esquemaIdPedido, id));
}
