import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdPedido } from "../dominio/pago";
import type { RepositorioPagos } from "../dominio/repositorio-pagos";

export async function obtenerCapturaPago(
  repositorio: RepositorioPagos,
  pedidoId: unknown,
): Promise<string> {
  return repositorio.captura(validarEntradaDeUsuario(esquemaIdPedido, pedidoId));
}
