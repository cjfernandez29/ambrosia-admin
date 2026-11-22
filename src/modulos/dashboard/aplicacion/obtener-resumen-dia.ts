import type { ResumenDia } from "../dominio/dashboard";
import type { RepositorioDashboard } from "../dominio/repositorio-dashboard";

export async function obtenerResumenDia(repositorio: RepositorioDashboard): Promise<ResumenDia> {
  return repositorio.resumen();
}
