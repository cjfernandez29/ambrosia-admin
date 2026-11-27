import type { Pagina } from "@/shared/utils/pagination";
import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaPaginaPendientes, type PagoPendiente } from "../dominio/pago";
import type { RepositorioPagos } from "../dominio/repositorio-pagos";

export async function listarPagosPendientes(
  repositorio: RepositorioPagos,
  pagina: unknown = 1,
): Promise<Pagina<PagoPendiente>> {
  return repositorio.pendientes(validarEntradaDeUsuario(esquemaPaginaPendientes, pagina));
}
