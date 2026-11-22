import type { ContadoresPorEtapa } from "../dominio/pedido";
import type { RepositorioPedidos } from "../dominio/repositorio-pedidos";

export async function obtenerContadoresPorEtapa(
  repositorio: RepositorioPedidos,
): Promise<ContadoresPorEtapa> {
  return repositorio.contadoresPorEtapa();
}
