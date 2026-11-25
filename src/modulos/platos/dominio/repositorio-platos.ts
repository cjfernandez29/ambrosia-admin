import type { Pagina } from "@/shared/utils/pagination";
import type { DatosPlato, FiltroPlatos, PlatoCatalogo } from "./plato";

export interface RepositorioPlatos {
  listar(filtro: FiltroPlatos): Promise<Pagina<PlatoCatalogo>>;
  obtener(id: string): Promise<PlatoCatalogo>;
  siguienteCodigo(): Promise<string>;
  crear(datos: DatosPlato): Promise<PlatoCatalogo>;
  editar(id: string, datos: DatosPlato): Promise<PlatoCatalogo>;
  eliminar(id: string): Promise<void>;
}
