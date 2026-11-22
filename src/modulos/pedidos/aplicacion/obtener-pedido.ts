import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdPedido, type PedidoAdmin } from "../dominio/pedido";
import type { RepositorioPedidos } from "../dominio/repositorio-pedidos";

export async function obtenerPedido(
  repositorio: RepositorioPedidos,
  id: unknown,
): Promise<PedidoAdmin> {
  return repositorio.obtener(validarEntradaDeUsuario(esquemaIdPedido, id));
}
