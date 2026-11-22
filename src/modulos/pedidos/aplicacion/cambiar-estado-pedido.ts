import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { ErrorTransicionInvalida } from "../dominio/error-transicion";
import { esquemaEstadoDestino, transicionesDisponibles, type PedidoAdmin } from "../dominio/pedido";
import type { RepositorioPedidos } from "../dominio/repositorio-pedidos";

export async function cambiarEstadoPedido(
  repositorio: RepositorioPedidos,
  pedido: PedidoAdmin,
  destino: unknown,
): Promise<PedidoAdmin> {
  const estado = validarEntradaDeUsuario(esquemaEstadoDestino, destino);
  if (!transicionesDisponibles(pedido).includes(estado)) throw new ErrorTransicionInvalida();
  return repositorio.cambiarEstado(pedido.id, estado);
}
