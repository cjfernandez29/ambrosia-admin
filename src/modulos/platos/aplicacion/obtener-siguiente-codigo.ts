import type { RepositorioPlatos } from "../dominio/repositorio-platos";

export async function obtenerSiguienteCodigo(repositorio: RepositorioPlatos): Promise<string> {
  return repositorio.siguienteCodigo();
}
