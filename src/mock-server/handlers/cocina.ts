import {
  crearErrorApi,
  esquemaConsultaPedidosCocinaDto,
  esquemaEtiquetaDto,
  esquemaId,
  esquemaPedidoCocinaDto,
  type EtapaCocinaDto,
  type EtiquetaDto,
  type PedidoCocinaDto,
} from "@/api";
import { leerDb, type PedidoDb } from "../db";
import { calcularEtapa } from "../reglas/estados-pedido";
import { exigirRol } from "../reglas/permisos";
import { ahora, validarEntrada } from "../utils";
import { buscarPedido, diaDe, reemplazarPedido } from "./pedidos";

const ROLES = ["administrador", "cocinero"] as const;
const ETAPAS_VISIBLES: readonly string[] = ["por_preparar", "en_cocina", "listo_para_entregar"];

function aPedidoCocina(pedido: PedidoDb): PedidoCocinaDto {
  const { plato } = pedido;
  return esquemaPedidoCocinaDto.parse({
    id: pedido.id,
    codigo: pedido.codigo,
    franja: pedido.franja,
    tipoEntrega: pedido.tipoEntrega,
    cliente: pedido.cliente.nombre,
    alergias: pedido.alergias,
    nota: pedido.nota,
    plato: { nombre: plato.nombre, gramos: plato.gramos },
    carbohidrato: plato.carbohidrato,
    bebida: plato.bebida,
    ensalada: plato.ensalada,
    cubiertos: plato.cubiertos,
    etapa: calcularEtapa(pedido) as EtapaCocinaDto,
  });
}

function exigirVisibleEnCocina(pedido: PedidoDb): void {
  if (pedido.pago.estado !== "confirmado" || !ETAPAS_VISIBLES.includes(calcularEtapa(pedido))) {
    throw crearErrorApi("NO_ENCONTRADO", "El pedido no está en la cocina.");
  }
}

export const handlerCocina = {
  pedidos(entrada: unknown): PedidoCocinaDto[] {
    const db = leerDb();
    exigirRol(db, ROLES);
    const { franja } = validarEntrada(esquemaConsultaPedidosCocinaDto, entrada ?? {});
    const dia = diaDe(undefined);
    return db.pedidos
      .filter((pedido) => pedido.dia === dia && pedido.pago.estado === "confirmado")
      .filter((pedido) => ETAPAS_VISIBLES.includes(calcularEtapa(pedido)))
      .filter((pedido) => !franja || pedido.franja === franja)
      .sort((a, b) => a.creadoEn.localeCompare(b.creadoEn))
      .map(aPedidoCocina);
  },

  empezar(id: unknown): PedidoCocinaDto {
    const usuario = exigirRol(leerDb(), ROLES);
    const pedido = buscarPedido(leerDb(), validarEntrada(esquemaId, id));
    exigirVisibleEnCocina(pedido);
    if (pedido.estado !== "recibido") {
      throw crearErrorApi("TRANSICION_INVALIDA", "El pedido ya empezó a prepararse.");
    }
    const actualizado: PedidoDb = {
      ...pedido,
      estado: "en_cocina",
      historialEstados: [
        ...pedido.historialEstados,
        { estado: "en_cocina", en: ahora().toISOString(), usuarioId: usuario.id },
      ],
    };
    reemplazarPedido(actualizado);
    return aPedidoCocina(actualizado);
  },

  listo(id: unknown): PedidoCocinaDto {
    const usuario = exigirRol(leerDb(), ROLES);
    const pedido = buscarPedido(leerDb(), validarEntrada(esquemaId, id));
    exigirVisibleEnCocina(pedido);
    if (pedido.estado !== "en_cocina" || pedido.listoEnCocinaEn) {
      throw crearErrorApi("TRANSICION_INVALIDA", "El pedido no está en preparación.");
    }
    const momento = ahora().toISOString();
    const actualizado: PedidoDb =
      pedido.tipoEntrega === "recojo"
        ? {
            ...pedido,
            estado: "listo_para_recoger",
            historialEstados: [
              ...pedido.historialEstados,
              { estado: "listo_para_recoger", en: momento, usuarioId: usuario.id },
            ],
          }
        : { ...pedido, listoEnCocinaEn: momento };
    reemplazarPedido(actualizado);
    return aPedidoCocina(actualizado);
  },

  etiqueta(id: unknown): EtiquetaDto {
    const db = leerDb();
    exigirRol(db, ROLES);
    const pedido = buscarPedido(db, validarEntrada(esquemaId, id));
    exigirVisibleEnCocina(pedido);
    return esquemaEtiquetaDto.parse({
      ...aPedidoCocina(pedido),
      direccion: pedido.direccion,
      referencia: pedido.referencia,
    });
  },
};
