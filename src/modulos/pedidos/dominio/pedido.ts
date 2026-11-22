import { z } from "zod";

export const ESTADOS_PEDIDO = [
  "recibido",
  "en_cocina",
  "en_camino",
  "listo_para_recoger",
  "entregado",
] as const;
export const ESTADOS_PAGO = ["por_confirmar", "confirmado", "rechazado"] as const;
export const ETAPAS_PEDIDO = [
  "pago_por_confirmar",
  "pago_rechazado",
  "por_preparar",
  "en_cocina",
  "listo_para_entregar",
  "en_camino",
  "entregado",
] as const;
export const TAMANO_PAGINA_PEDIDOS = 10;
export const LONGITUD_MAXIMA_BUSQUEDA = 80;

export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];
export type EstadoPago = (typeof ESTADOS_PAGO)[number];
export type EtapaPedido = (typeof ETAPAS_PEDIDO)[number];
export type TipoEntrega = "delivery" | "recojo";
export type MetodoPago = "yape" | "plin" | "transferencia";

export interface ItemPorcion {
  nombre: string;
  gramos: number;
}

export interface PedidoAdmin {
  id: string;
  codigo: string;
  dia: string;
  creadoEn: string;
  cliente: { id: string; nombre: string; telefono: string };
  alergias: string[];
  nota: string | null;
  plato: {
    nombre: string;
    gramos: number;
    carbohidrato: ItemPorcion;
    bebida: ItemPorcion | null;
    ensalada: ItemPorcion | null;
    cubiertos: boolean;
    extras: string[];
  };
  tipoEntrega: TipoEntrega;
  franja: string;
  direccion: string | null;
  referencia: string | null;
  repartidor: { id: string; nombre: string } | null;
  pago: {
    metodo: MetodoPago;
    montoCentimos: number;
    numeroOperacion: string | null;
    capturaUrl: string | null;
    estado: EstadoPago;
  };
  estado: EstadoPedido;
  listoEnCocinaEn: string | null;
  totalCentimos: number;
  historialEstados: { estado: EstadoPedido; en: string; usuarioId: string | null }[];
}

export interface ContadorEtapa {
  etapa: EtapaPedido;
  cantidad: number;
}

export interface ContadoresPorEtapa {
  dia: string;
  total: number;
  porEtapa: ContadorEtapa[];
}

export type FiltroEstado = "todos" | EtapaPedido;

export interface FiltroPedidos {
  estado: FiltroEstado;
  q: string;
  pagina: number;
}

export function calcularEtapaPedido(
  pedido: Pick<PedidoAdmin, "estado" | "listoEnCocinaEn"> & {
    pago: Pick<PedidoAdmin["pago"], "estado">;
  },
): EtapaPedido {
  switch (pedido.estado) {
    case "recibido":
      if (pedido.pago.estado === "confirmado") return "por_preparar";
      return pedido.pago.estado === "rechazado" ? "pago_rechazado" : "pago_por_confirmar";
    case "en_cocina":
      return pedido.listoEnCocinaEn ? "listo_para_entregar" : "en_cocina";
    case "listo_para_recoger":
      return "listo_para_entregar";
    case "en_camino":
      return "en_camino";
    case "entregado":
      return "entregado";
  }
}

export function transicionesDisponibles(
  pedido: Pick<PedidoAdmin, "estado" | "tipoEntrega"> & {
    pago: Pick<PedidoAdmin["pago"], "estado">;
  },
): EstadoPedido[] {
  switch (pedido.estado) {
    case "recibido":
      return pedido.pago.estado === "confirmado" ? ["en_cocina"] : [];
    case "en_cocina":
      return pedido.tipoEntrega === "recojo" ? ["listo_para_recoger"] : [];
    case "listo_para_recoger":
    case "en_camino":
      return ["entregado"];
    case "entregado":
      return [];
  }
}

export function requiereAsignarRepartidor(
  pedido: Pick<PedidoAdmin, "estado" | "tipoEntrega" | "listoEnCocinaEn">,
): boolean {
  return (
    pedido.tipoEntrega === "delivery" &&
    pedido.estado === "en_cocina" &&
    Boolean(pedido.listoEnCocinaEn)
  );
}

export const esquemaEstadoDestino = z.enum(ESTADOS_PEDIDO);
export const esquemaIdPedido = z.string().regex(/^[a-z0-9-]{1,64}$/, "Pedido no válido.");

interface ParametrosFiltro {
  estado?: string | null;
  q?: string | null;
  pagina?: string | null;
}

export function analizarFiltrosPedidos(parametros: ParametrosFiltro): FiltroPedidos {
  const estado = (ETAPAS_PEDIDO as readonly string[]).includes(parametros.estado ?? "")
    ? (parametros.estado as EtapaPedido)
    : "todos";
  const pagina = Number(parametros.pagina);
  return {
    estado,
    q: (parametros.q ?? "").trim().slice(0, LONGITUD_MAXIMA_BUSQUEDA),
    pagina: Number.isInteger(pagina) && pagina >= 1 ? pagina : 1,
  };
}

export function aParametrosFiltro(filtro: FiltroPedidos): URLSearchParams {
  const parametros = new URLSearchParams();
  if (filtro.estado !== "todos") parametros.set("estado", filtro.estado);
  if (filtro.q) parametros.set("q", filtro.q);
  if (filtro.pagina > 1) parametros.set("pagina", String(filtro.pagina));
  return parametros;
}
