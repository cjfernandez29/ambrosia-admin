import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaFiltroProduccion, type ProduccionDelDia } from "../dominio/produccion";
import type { RepositorioProduccion } from "../dominio/repositorio-produccion";

export async function obtenerProduccion(
  repositorio: RepositorioProduccion,
  filtro: unknown,
): Promise<ProduccionDelDia> {
  return repositorio.obtener(validarEntradaDeUsuario(esquemaFiltroProduccion, filtro));
}
