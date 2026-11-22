import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdPedido, type PagoResuelto } from "../dominio/pago";
import type { RepositorioPagos } from "../dominio/repositorio-pagos";

export async function confirmarPago(
  repositorio: RepositorioPagos,
  pedidoId: unknown,
): Promise<PagoResuelto> {
  return repositorio.confirmar(validarEntradaDeUsuario(esquemaIdPedido, pedidoId));
}
