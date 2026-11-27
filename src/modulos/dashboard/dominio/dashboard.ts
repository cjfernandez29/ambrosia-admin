export const INTERVALO_SONDEO_MS = 15_000;
export const ETAPAS = [
  "pago_por_confirmar",
  "pago_rechazado",
  "por_preparar",
  "en_cocina",
  "listo_para_entregar",
  "en_camino",
  "entregado",
] as const;

export type EtapaResumen = (typeof ETAPAS)[number];

export interface ResumenDia {
  dia: string;
  pedidos: number;
  entregados: number;
  ventasCentimos: number;
  pagosPorConfirmar: number;
  porEstado: { estado: EtapaResumen; cantidad: number }[];
  porFranja: { franja: string; cantidad: number }[];
  platosMasPedidos: { plato: string; cantidad: number }[];
  contadores: Contadores;
}

export interface Contadores {
  pagosPorConfirmar?: number;
  porPreparar?: number;
  listos?: number;
}

export function porcentajeDelMaximo(cantidad: number, cantidades: readonly number[]): number {
  const maximo = Math.max(0, ...cantidades);
  if (maximo === 0 || cantidad <= 0) return 0;
  return Math.max(Math.round((cantidad / maximo) * 100), 4);
}

export function estadosVisibles(porEstado: ResumenDia["porEstado"]): ResumenDia["porEstado"] {
  return porEstado.filter(({ estado, cantidad }) => estado !== "pago_rechazado" || cantidad > 0);
}
