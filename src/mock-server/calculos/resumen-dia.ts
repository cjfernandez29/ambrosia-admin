import { ETAPAS_PEDIDO, type ResumenDiaDto } from "@/api";
import { formatearRangoHoras } from "@/shared/utils/dates";
import type { Db, PedidoDb } from "../db";
import { calcularEtapa } from "../reglas/estados-pedido";

export const FRANJA_INMEDIATA = "Inmediata";
export const MAXIMO_PLATOS_MAS_PEDIDOS = 4;

function minutosDeFranja(franja: string): number {
  const coincidencia = /^(\d{1,2}):(\d{2})/.exec(franja);
  if (!coincidencia) return Number.MAX_SAFE_INTEGER;
  const hora = Number(coincidencia[1]);
  return (hora < 8 ? hora + 12 : hora) * 60 + Number(coincidencia[2]);
}

export function calcularPorFranja(
  db: Db,
  pedidos: readonly PedidoDb[],
): ResumenDiaDto["porFranja"] {
  const etiquetas = new Set<string>([
    FRANJA_INMEDIATA,
    ...db.configuracion.franjas
      .filter((franja) => franja.activa)
      .map((franja) => formatearRangoHoras(franja.inicio, franja.fin)),
    ...pedidos.map((pedido) => pedido.franja),
  ]);
  return [...etiquetas]
    .sort((a, b) => {
      if (a === FRANJA_INMEDIATA) return -1;
      if (b === FRANJA_INMEDIATA) return 1;
      return minutosDeFranja(a) - minutosDeFranja(b);
    })
    .map((franja) => ({
      franja,
      cantidad: pedidos.filter((pedido) => pedido.franja === franja).length,
    }));
}

export function calcularPlatosMasPedidos(
  pedidos: readonly PedidoDb[],
): ResumenDiaDto["platosMasPedidos"] {
  const conteo = new Map<string, number>();
  for (const pedido of pedidos) {
    conteo.set(pedido.plato.nombre, (conteo.get(pedido.plato.nombre) ?? 0) + 1);
  }
  return [...conteo.entries()]
    .map(([plato, cantidad]) => ({ plato, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad || a.plato.localeCompare(b.plato, "es"))
    .slice(0, MAXIMO_PLATOS_MAS_PEDIDOS);
}

export function calcularResumenDia(db: Db, dia: string): Omit<ResumenDiaDto, "contadores"> {
  const delDia = db.pedidos.filter((pedido) => pedido.dia === dia);
  const etapas = delDia.map((pedido) => calcularEtapa(pedido));
  return {
    dia,
    pedidos: delDia.length,
    entregados: delDia.filter((pedido) => pedido.estado === "entregado").length,
    ventasCentimos: delDia
      .filter((pedido) => pedido.pago.estado === "confirmado")
      .reduce((suma, pedido) => suma + pedido.totalCentimos, 0),
    pagosPorConfirmar: etapas.filter((etapa) => etapa === "pago_por_confirmar").length,
    porEstado: ETAPAS_PEDIDO.map((estado) => ({
      estado,
      cantidad: etapas.filter((etapa) => etapa === estado).length,
    })),
    porFranja: calcularPorFranja(db, delDia),
    platosMasPedidos: calcularPlatosMasPedidos(delDia),
  };
}
