import type { Configuracion, Franja, HorarioPedidos, MetodoPago, Zona } from "./configuracion";

export interface RepositorioConfiguracion {
  obtener(): Promise<Configuracion>;
  guardarPedidos(horario: HorarioPedidos): Promise<Configuracion>;
  guardarFranjas(franjas: readonly Franja[]): Promise<Configuracion>;
  guardarZonas(zonas: readonly Zona[]): Promise<Configuracion>;
  guardarMetodosPago(metodos: readonly MetodoPago[]): Promise<Configuracion>;
}
