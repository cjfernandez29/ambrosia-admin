import type { Pagina } from "@/shared/utils/pagination";
import type { ClienteResumen, FiltroClientes } from "../dominio/cliente";
import type { RepositorioClientes } from "../dominio/repositorio-clientes";

export async function listarClientes(
  repositorio: RepositorioClientes,
  filtro: FiltroClientes,
): Promise<Pagina<ClienteResumen>> {
  return repositorio.listar({ ...filtro, q: filtro.q?.trim() || undefined });
}
