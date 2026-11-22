import type { Pagina } from "@/shared/utils/pagination";
import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaFiltroPagosConfirmados, type PagoConfirmado } from "../dominio/pago";
import type { RepositorioPagos } from "../dominio/repositorio-pagos";

export async function listarPagosConfirmados(
  repositorio: RepositorioPagos,
  filtro: unknown,
): Promise<Pagina<PagoConfirmado>> {
  return repositorio.confirmados(validarEntradaDeUsuario(esquemaFiltroPagosConfirmados, filtro));
}
