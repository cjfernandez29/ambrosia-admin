import type { Pagina } from "@/shared/utils/pagination";
import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdCliente, esquemaNumeroPagina, type PedidoHistorial } from "../dominio/cliente";
import type { RepositorioClientes } from "../dominio/repositorio-clientes";

export async function listarHistorialCliente(
  repositorio: RepositorioClientes,
  id: unknown,
  pagina: unknown,
): Promise<Pagina<PedidoHistorial>> {
  return repositorio.historial(
    validarEntradaDeUsuario(esquemaIdCliente, id),
    validarEntradaDeUsuario(esquemaNumeroPagina, pagina),
  );
}
