import type { Pagina } from "@/shared/utils/pagination";
import type { FiltroPlatos, PlatoCatalogo } from "../dominio/plato";
import type { RepositorioPlatos } from "../dominio/repositorio-platos";

export async function listarPlatos(
  repositorio: RepositorioPlatos,
  filtro: FiltroPlatos,
): Promise<Pagina<PlatoCatalogo>> {
  return repositorio.listar(filtro);
}
