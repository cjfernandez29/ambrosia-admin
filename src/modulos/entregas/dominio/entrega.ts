import { z } from "zod";
import type { Pagina } from "@/shared/utils/pagination";

export const INTERVALO_SONDEO_MS = 15_000;
export const TAMANO_PAGINA_MIS_ENTREGAS = 10;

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
  entregas: Pagina<EntregaRepartidor>;
}

export function sinPedidoListo(pedidos: readonly PedidoListo[], id: string): PedidoListo[] {
  return pedidos.filter((pedido) => pedido.id !== id);
}

export function conEntregaMarcada(mias: MisEntregas, id: string): MisEntregas {
  if (!mias.entregas.items.some((entrega) => entrega.id === id)) return mias;
  return {
    ...mias,
    porEntregar: Math.max(0, mias.porEntregar - 1),
    entregadosHoy: mias.entregadosHoy + 1,
    entregas: {
      ...mias.entregas,
      items: mias.entregas.items.filter((entrega) => entrega.id !== id),
      total: Math.max(0, mias.entregas.total - 1),
    },
  };
}

export const esquemaIdEntrega = z.string().regex(/^[a-z0-9-]{1,64}$/, "Pedido no válido.");
export const esquemaIdRepartidor = z.string().regex(/^[a-z0-9-]{1,64}$/, "Elige un repartidor.");

const PATRON_TELEFONO = /^\+?\d{6,15}$/;

export function enlaceTelefono(telefono: string): string | null {
  return PATRON_TELEFONO.test(telefono) ? `tel:${telefono}` : null;
}
