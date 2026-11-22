import type { Configuracion } from "../dominio/configuracion";
import type { RepositorioConfiguracion } from "../dominio/repositorio-configuracion";

export function obtenerConfiguracion(
  repositorio: RepositorioConfiguracion,
): Promise<Configuracion> {
  return repositorio.obtener();
}
