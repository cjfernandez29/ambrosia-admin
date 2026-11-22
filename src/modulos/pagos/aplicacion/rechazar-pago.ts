import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdPedido, esquemaMotivoRechazo, type PagoResuelto } from "../dominio/pago";
import type { RepositorioPagos } from "../dominio/repositorio-pagos";

export async function rechazarPago(
  repositorio: RepositorioPagos,
  pedidoId: unknown,
  motivo?: unknown,
): Promise<PagoResuelto> {
  return repositorio.rechazar(
    validarEntradaDeUsuario(esquemaIdPedido, pedidoId),
    validarEntradaDeUsuario(esquemaMotivoRechazo, motivo) || undefined,
  );
}
