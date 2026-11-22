import type { FiltroProduccion, ProduccionDelDia } from "./produccion";

export interface RepositorioProduccion {
  obtener(filtro: FiltroProduccion): Promise<ProduccionDelDia>;
}
