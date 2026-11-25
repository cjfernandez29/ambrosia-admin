import type {
  Configuracion,
  FranjaEditable,
  HorarioPedidos,
  MetodoPagoEditable,
  PuntoRecojoEditable,
  ZonaEditable,
} from "./configuracion";

export interface RepositorioConfiguracion {
  obtener(): Promise<Configuracion>;
  guardarPedidos(horario: HorarioPedidos): Promise<Configuracion>;
  guardarFranjas(franjas: readonly FranjaEditable[]): Promise<Configuracion>;
  guardarZonas(zonas: readonly ZonaEditable[]): Promise<Configuracion>;
  guardarPuntosRecojo(puntos: readonly PuntoRecojoEditable[]): Promise<Configuracion>;
  guardarMetodosPago(metodos: readonly MetodoPagoEditable[]): Promise<Configuracion>;
}
