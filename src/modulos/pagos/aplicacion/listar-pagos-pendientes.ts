import type { PagoPendiente } from "../dominio/pago";
import type { RepositorioPagos } from "../dominio/repositorio-pagos";

export async function listarPagosPendientes(
  repositorio: RepositorioPagos,
): Promise<PagoPendiente[]> {
  return repositorio.pendientes();
}
