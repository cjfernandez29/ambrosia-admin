import type { Contadores } from "../dominio/dashboard";
import type { RepositorioDashboard } from "../dominio/repositorio-dashboard";

export async function obtenerContadores(repositorio: RepositorioDashboard): Promise<Contadores> {
  return repositorio.contadores();
}
