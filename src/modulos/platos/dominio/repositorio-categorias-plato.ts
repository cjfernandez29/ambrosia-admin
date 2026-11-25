import type { CategoriaPlato, DatosCategoria } from "./plato";

export interface RepositorioCategoriasPlato {
  listar(): Promise<CategoriaPlato[]>;
  crear(datos: DatosCategoria): Promise<CategoriaPlato>;
  editar(id: string, datos: DatosCategoria): Promise<CategoriaPlato>;
  eliminar(id: string): Promise<void>;
}
