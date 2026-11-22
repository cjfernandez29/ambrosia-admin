import {
  crearErrorApi,
  esquemaAsignarRepartidorDto,
  esquemaConsultaMisEntregasDto,
  esquemaConsultaRepartidoresDto,
  esquemaId,
  type EntregaResueltaDto,
  type MisEntregasDto,
  type PedidoListoDto,
  type RepartidorDto,
} from "@/api";
import { leerDb, type PedidoDb } from "../db";
import { calcularEtapa } from "../reglas/estados-pedido";
import { exigirRepartidorDelPedido, exigirRol } from "../reglas/permisos";
import { ahora, validarEntrada } from "../utils";
import { buscarPedido, diaDe, reemplazarPedido } from "./pedidos";

const ROL_ADMINISTRADOR = ["administrador"] as const;
const ROL_REPARTIDOR = ["repartidor"] as const;
const MENSAJE_NO_LISTO = "El pedido ya no está listo para entregar.";

function estaListo(pedido: PedidoDb): boolean {
  return pedido.pago.estado === "confirmado" && calcularEtapa(pedido) === "listo_para_entregar";
}

function exigirListo(pedido: PedidoDb): void {
  if (!estaListo(pedido)) throw crearErrorApi("CONFLICTO", MENSAJE_NO_LISTO);
}

function aResuelta(pedido: PedidoDb): EntregaResueltaDto {
  return {
    id: pedido.id,
    codigo: pedido.codigo,
    estado: pedido.estado === "en_camino" ? "en_camino" : "entregado",
  };
}

export const handlerEntregas = {
  listos(): PedidoListoDto[] {
    const db = leerDb();
    exigirRol(db, ROL_ADMINISTRADOR);
    const dia = diaDe(undefined);
    return db.pedidos
      .filter((pedido) => pedido.dia === dia && estaListo(pedido))
      .sort((a, b) => a.creadoEn.localeCompare(b.creadoEn))
      .map((pedido) => ({
        id: pedido.id,
        codigo: pedido.codigo,
        franja: pedido.franja,
        tipoEntrega: pedido.tipoEntrega,
        cliente: pedido.cliente.nombre,
        plato: pedido.plato.nombre,
        direccion: pedido.direccion,
        referencia: pedido.referencia,
        nota: pedido.nota,
      }));
  },

  repartidores(entrada: unknown): RepartidorDto[] {
    const db = leerDb();
    exigirRol(db, ROL_ADMINISTRADOR);
    const { activos } = validarEntrada(esquemaConsultaRepartidoresDto, entrada ?? {});
    return db.usuariosEquipo
      .filter((usuario) => usuario.rol === "repartidor")
      .filter((usuario) => activos !== "true" || usuario.activo)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
      .map(({ id, nombre }) => ({ id, nombre }));
  },

  entregaDirecta(id: unknown): EntregaResueltaDto {
    const usuario = exigirRol(leerDb(), ROL_ADMINISTRADOR);
    const pedido = buscarPedido(leerDb(), validarEntrada(esquemaId, id));
    exigirListo(pedido);
    const actualizado: PedidoDb = {
      ...pedido,
      estado: "entregado",
      historialEstados: [
        ...pedido.historialEstados,
        { estado: "entregado", en: ahora().toISOString(), usuarioId: usuario.id },
      ],
    };
    reemplazarPedido(actualizado);
    return aResuelta(actualizado);
  },

  asignar(id: unknown, entrada: unknown): EntregaResueltaDto {
    const usuario = exigirRol(leerDb(), ROL_ADMINISTRADOR);
    const { repartidorId } = validarEntrada(esquemaAsignarRepartidorDto, entrada);
    const db = leerDb();
    const pedido = buscarPedido(db, validarEntrada(esquemaId, id));
    exigirListo(pedido);
    const repartidor = db.usuariosEquipo.find((candidato) => candidato.id === repartidorId);
    if (!repartidor || repartidor.rol !== "repartidor" || !repartidor.activo) {
      throw crearErrorApi("REGLA_NEGOCIO", "El repartidor no existe o no está activo.", {
        repartidorId: "Elige un repartidor activo.",
      });
    }
    if (!pedido.direccion) {
      throw crearErrorApi("REGLA_NEGOCIO", "El pedido no tiene dirección de entrega.");
    }
    const actualizado: PedidoDb = {
      ...pedido,
      estado: "en_camino",
      repartidor: { id: repartidor.id, nombre: repartidor.nombre },
      historialEstados: [
        ...pedido.historialEstados,
        { estado: "en_camino", en: ahora().toISOString(), usuarioId: usuario.id },
      ],
    };
    reemplazarPedido(actualizado);
    return aResuelta(actualizado);
  },

  misEntregas(entrada: unknown): MisEntregasDto {
    const db = leerDb();
    const usuario = exigirRol(db, ROL_REPARTIDOR);
    const { dia: diaEntrada } = validarEntrada(esquemaConsultaMisEntregasDto, entrada ?? {});
    const dia = diaDe(diaEntrada);
    const propios = db.pedidos.filter(
      (pedido) => pedido.dia === dia && pedido.repartidor?.id === usuario.id,
    );
    const enCamino = propios.filter((pedido) => pedido.estado === "en_camino");
    return {
      dia,
      porEntregar: enCamino.length,
      entregadosHoy: propios.filter((pedido) => pedido.estado === "entregado").length,
      entregas: enCamino
        .sort((a, b) => a.creadoEn.localeCompare(b.creadoEn))
        .map((pedido) => ({
          id: pedido.id,
          codigo: pedido.codigo,
          estado: "en_camino" as const,
          cliente: { nombre: pedido.cliente.nombre, telefono: pedido.cliente.telefono },
          plato: pedido.plato.nombre,
          direccion: pedido.direccion,
          referencia: pedido.referencia,
        })),
    };
  },

  marcarEntregado(id: unknown): EntregaResueltaDto {
    const usuario = exigirRol(leerDb(), ROL_REPARTIDOR);
    const pedido = buscarPedido(leerDb(), validarEntrada(esquemaId, id));
    exigirRepartidorDelPedido(usuario, pedido);
    if (pedido.estado !== "en_camino") {
      throw crearErrorApi("TRANSICION_INVALIDA", "El pedido no está en camino.");
    }
    const actualizado: PedidoDb = {
      ...pedido,
      estado: "entregado",
      historialEstados: [
        ...pedido.historialEstados,
        { estado: "entregado", en: ahora().toISOString(), usuarioId: usuario.id },
      ],
    };
    reemplazarPedido(actualizado);
    return aResuelta(actualizado);
  },
};
