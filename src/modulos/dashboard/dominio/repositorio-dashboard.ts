import type { Contadores, ResumenDia } from "./dashboard";

export interface RepositorioDashboard {
  resumen(): Promise<ResumenDia>;
  contadores(): Promise<Contadores>;
}
