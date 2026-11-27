import { z } from "zod";

export const INTERVALO_SONDEO_MS = 15_000;
export const TAMANO_PAGINA_TABLA = 10;
export const FRANJA_INMEDIATA = "Inmediata";

export const ETAPAS_COCINA = ["por_preparar", "en_cocina", "listo_para_entregar"] as const;

export type EtapaCocina = (typeof ETAPAS_COCINA)[number];
export type TipoEntrega = "delivery" | "recojo";

export interface ItemPorcion {
  nombre: string;
  gramos: number;
}

export interface PedidoCocina {
  id: string;
  codigo: string;
  franja: string;
  tipoEntrega: TipoEntrega;
  cliente: string;
  alergias: string[];
  nota: string | null;
  plato: ItemPorcion;
  carbohidrato: ItemPorcion;
  bebida: ItemPorcion | null;
  ensalada: ItemPorcion | null;
  cubiertos: boolean;
  etapa: EtapaCocina;
}

export interface Etiqueta extends PedidoCocina {
  direccion: string | null;
  referencia: string | null;
}

export type AccionCocina = "empezar" | "listo";

export const esquemaIdPedido = z.string().regex(/^[a-z0-9-]{1,64}$/, "Pedido no válido.");

export function accionSiguiente(etapa: EtapaCocina): AccionCocina | null {
  if (etapa === "por_preparar") return "empezar";
  if (etapa === "en_cocina") return "listo";
  return null;
}

export function accionesParaMover(origen: EtapaCocina, destino: EtapaCocina): AccionCocina[] {
  const desde = ETAPAS_COCINA.indexOf(origen);
  const hasta = ETAPAS_COCINA.indexOf(destino);
  const acciones: AccionCocina[] = [];
  for (let indice = desde; indice < hasta; indice += 1) {
    const accion = accionSiguiente(ETAPAS_COCINA[indice]!);
    if (accion) acciones.push(accion);
  }
  return acciones;
}

export function etapaTrasAcciones(etapa: EtapaCocina, acciones: readonly AccionCocina[]): EtapaCocina {
  return acciones.reduce<EtapaCocina>(
    (actual, accion) => (accion === "empezar" ? "en_cocina" : "listo_para_entregar"),
    etapa,
  );
}

export function puedeMoverse(etapa: EtapaCocina): boolean {
  return accionSiguiente(etapa) !== null;
}

export function agruparPorEtapa(
  pedidos: readonly PedidoCocina[],
): Record<EtapaCocina, PedidoCocina[]> {
  return {
    por_preparar: pedidos.filter(({ etapa }) => etapa === "por_preparar"),
    en_cocina: pedidos.filter(({ etapa }) => etapa === "en_cocina"),
    listo_para_entregar: pedidos.filter(({ etapa }) => etapa === "listo_para_entregar"),
  };
}

function minutosDeFranja(franja: string): number {
  const coincidencia = /^(\d{1,2}):(\d{2})/.exec(franja);
  if (!coincidencia) return Number.MAX_SAFE_INTEGER;
  const hora = Number(coincidencia[1]);
  return (hora < 8 ? hora + 12 : hora) * 60 + Number(coincidencia[2]);
}

export function franjasDe(pedidos: readonly PedidoCocina[]): string[] {
  return [...new Set(pedidos.map(({ franja }) => franja))].sort((a, b) => {
    if (a === FRANJA_INMEDIATA) return -1;
    if (b === FRANJA_INMEDIATA) return 1;
    return minutosDeFranja(a) - minutosDeFranja(b);
  });
}

export function filtrarPorFranja(
  pedidos: readonly PedidoCocina[],
  franja: string | null,
): PedidoCocina[] {
  return franja === null ? [...pedidos] : pedidos.filter((pedido) => pedido.franja === franja);
}
