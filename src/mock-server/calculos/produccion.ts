import {
  TIPOS_COMPONENTE_PRODUCCION,
  type ComponenteProduccionDto,
  type TipoComponenteProduccionDto,
} from "@/api";
import type { PedidoDb } from "../db";
import { calcularEtapa } from "../reglas/estados-pedido";

const ETAPAS_PREPARADAS = ["listo_para_entregar", "en_camino", "entregado"];

export function esPedidoDeProduccion(pedido: PedidoDb): boolean {
  return pedido.pago.estado === "confirmado";
}

export function estaPreparado(pedido: PedidoDb): boolean {
  return ETAPAS_PREPARADAS.includes(calcularEtapa(pedido));
}

interface Linea {
  tipo: TipoComponenteProduccionDto;
  nombre: string;
  gramos: number;
}

function lineasDe(pedido: PedidoDb): Linea[] {
  const { plato } = pedido;
  const lineas: Linea[] = [
    { tipo: "plato", nombre: plato.nombre, gramos: plato.gramos },
    { tipo: "carbohidrato", nombre: plato.carbohidrato.nombre, gramos: plato.carbohidrato.gramos },
  ];
  if (plato.ensalada) {
    lineas.push({ tipo: "ensalada", nombre: plato.ensalada.nombre, gramos: plato.ensalada.gramos });
  }
  if (plato.bebida) {
    lineas.push({ tipo: "bebida", nombre: plato.bebida.nombre, gramos: plato.bebida.gramos });
  }
  return lineas;
}

export function calcularComponentes(pedidos: readonly PedidoDb[]): ComponenteProduccionDto[] {
  const acumulado = new Map<string, ComponenteProduccionDto>();
  for (const pedido of pedidos) {
    const preparado = estaPreparado(pedido);
    for (const { tipo, nombre, gramos } of lineasDe(pedido)) {
      const clave = `${tipo}:${nombre}`;
      const actual = acumulado.get(clave) ?? {
        tipo,
        nombre,
        porciones: 0,
        gramosTotales: 0,
        gramosPendientes: 0,
      };
      actual.porciones += 1;
      actual.gramosTotales += gramos;
      if (!preparado) actual.gramosPendientes += gramos;
      acumulado.set(clave, actual);
    }
  }
  return [...acumulado.values()].sort(
    (a, b) =>
      TIPOS_COMPONENTE_PRODUCCION.indexOf(a.tipo) - TIPOS_COMPONENTE_PRODUCCION.indexOf(b.tipo) ||
      a.nombre.localeCompare(b.nombre, "es"),
  );
}
