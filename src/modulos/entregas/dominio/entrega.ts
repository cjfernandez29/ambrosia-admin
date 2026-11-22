import { z } from "zod";

export const INTERVALO_SONDEO_MS = 15_000;

export type TipoEntrega = "delivery" | "recojo";

export interface PedidoListo {
  id: string;
  codigo: string;
  franja: string;
  tipoEntrega: TipoEntrega;
  cliente: string;
  plato: string;
  direccion: string | null;
  referencia: string | null;
  nota: string | null;
}

export interface Repartidor {
  id: string;
  nombre: string;
}

export interface EntregaResuelta {
  id: string;
  codigo: string;
  estado: "en_camino" | "entregado";
}

export interface EntregaRepartidor {
  id: string;
  codigo: string;
  estado: "en_camino" | "entregado";
  cliente: { nombre: string; telefono: string };
  plato: string;
  direccion: string | null;
  referencia: string | null;
}

export interface MisEntregas {
  dia: string;
  porEntregar: number;
  entregadosHoy: number;
  entregas: EntregaRepartidor[];
}

export const esquemaIdEntrega = z.string().regex(/^[a-z0-9-]{1,64}$/, "Pedido no válido.");
export const esquemaIdRepartidor = z.string().regex(/^[a-z0-9-]{1,64}$/, "Elige un repartidor.");

const PATRON_TELEFONO = /^\+?\d{6,15}$/;

export function enlaceTelefono(telefono: string): string | null {
  return PATRON_TELEFONO.test(telefono) ? `tel:${telefono}` : null;
}
