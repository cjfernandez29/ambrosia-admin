import { z } from "zod";
import type { Pagina } from "@/shared/utils/pagination";

export const INTERVALO_SONDEO_MS = 15_000;

export const TODOS_LOS_REPARTIDORES = "todos";

export const TAMANO_PAGINA_ASIGNADOS = 10;

export type EstadoAsignado = "en_camino" | "entregado";

export interface RepartidorAsignado {
  id: string;
  nombre: string;
}

export interface PedidoAsignado {
  id: string;
  codigo: string;
  franja: string;
  cliente: string;
  plato: string;
  direccion: string | null;
  repartidor: RepartidorAsignado;
  estado: EstadoAsignado;
  asignadoEn: string;
  entregadoEn: string | null;
}

export interface ResumenRepartidor extends RepartidorAsignado {
  enCamino: number;
  entregados: number;
}

export interface PedidosAsignados {
  dia: string;
  enCamino: number;
  entregados: number;
  repartidores: ResumenRepartidor[];
  pedidos: Pagina<PedidoAsignado>;
}

export interface FiltroPedidosAsignados {
  repartidorId: string | null;
}

const esquemaIdRepartidor = z.string().regex(/^[a-z0-9-]{1,64}$/);

export function analizarFiltroPedidosAsignados(parametros: {
  repartidor?: string | null;
}): FiltroPedidosAsignados {
  const recibido = esquemaIdRepartidor.safeParse(parametros.repartidor ?? "");
  return {
    repartidorId:
      recibido.success && recibido.data !== TODOS_LOS_REPARTIDORES ? recibido.data : null,
  };
}

export function aParametrosFiltroAsignados(filtro: FiltroPedidosAsignados): URLSearchParams {
  const parametros = new URLSearchParams();
  if (filtro.repartidorId) parametros.set("repartidor", filtro.repartidorId);
  return parametros;
}
