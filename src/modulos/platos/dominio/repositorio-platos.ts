import type { Pagina } from "@/shared/utils/pagination";
import type { DatosPlato, DatosPrevia, FiltroPlatos, PlatoCatalogo, PreviaPlato } from "./plato";

export interface RepositorioPlatos {
  listar(filtro: FiltroPlatos): Promise<Pagina<PlatoCatalogo>>;
  obtener(id: string): Promise<PlatoCatalogo>;
  crear(datos: DatosPlato): Promise<PlatoCatalogo>;
  editar(id: string, datos: DatosPlato): Promise<PlatoCatalogo>;
  previsualizar(datos: DatosPrevia): Promise<PreviaPlato>;
}
