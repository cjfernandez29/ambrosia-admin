import { crearRepositorioEntregas } from "../../infraestructura/fabrica-repositorio-entregas";
import { crearRepositorioMisEntregas } from "../../infraestructura/fabrica-repositorio-mis-entregas";

export const repositorioEntregas = crearRepositorioEntregas();
export const repositorioMisEntregas = crearRepositorioMisEntregas();
