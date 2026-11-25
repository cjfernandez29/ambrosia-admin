import { crearRepositorioCategoriasPlato } from "../../infraestructura/fabrica-repositorio-categorias-plato";
import { crearRepositorioPlatos } from "../../infraestructura/fabrica-repositorio-platos";

export const repositorioPlatos = crearRepositorioPlatos();
export const repositorioCategoriasPlato = crearRepositorioCategoriasPlato();
