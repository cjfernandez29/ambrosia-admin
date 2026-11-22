import {
  ETAPAS_PEDIDO,
  crearErrorApi,
  esquemaCambiarEstadoPedidoDto,
  esquemaConsultaContadoresPedidosDto,
  esquemaConsultaPedidosAdminDto,
  esquemaId,
  esquemaPedidoAdminDto,
  type ContadoresPorEtapaDto,
  type PaginaDto,
  type PedidoAdminDto,
} from "@/api";
import { claveDiaLima } from "@/shared/utils/dates";
import { escribirDb, leerDb, type Db, type PedidoDb } from "../db";
import { calcularEtapa, puedeCambiarA } from "../reglas/estados-pedido";
import { exigirRol } from "../reglas/permisos";
import { ahora, normalizarTexto, paginar, validarEntrada } from "../utils";

const ROLES = ["administrador"] as const;

export function aPedidoDto(pedido: PedidoDb): PedidoAdminDto {
  return esquemaPedidoAdminDto.parse(pedido);
}

export function diaDe(dia: string | undefined): string {
  return dia ?? claveDiaLima(ahora());
}

export function buscarPedido(db: Db, id: unknown): PedidoDb {
  const idValido = validarEntrada(esquemaId, id);
  const pedido = db.pedidos.find((candidato) => candidato.id === idValido);
  if (!pedido) throw crearErrorApi("NO_ENCONTRADO", "El pedido no existe.");
  return pedido;
}

export function reemplazarPedido(pedido: PedidoDb): Db {
  return escribirDb((actual) => ({
    ...actual,
    pedidos: actual.pedidos.map((candidato) => (candidato.id === pedido.id ? pedido : candidato)),
  }));
}

export const handlerPedidos = {
  listar(entrada: unknown): PaginaDto<PedidoAdminDto> {
    const db = leerDb();
    exigirRol(db, ROLES);
    const consulta = validarEntrada(esquemaConsultaPedidosAdminDto, entrada ?? {});
    const dia = diaDe(consulta.dia);
    const texto = normalizarTexto(consulta.q ?? "");
    const filtrados = db.pedidos
      .filter((pedido) => pedido.dia === dia)
      .filter((pedido) => !consulta.estado || calcularEtapa(pedido) === consulta.estado)
      .filter(
        (pedido) =>
          !texto ||
          pedido.codigo.toLowerCase().includes(texto) ||
          normalizarTexto(pedido.cliente.nombre).includes(texto),
      )
      .sort((a, b) => b.codigo.localeCompare(a.codigo))
      .map(aPedidoDto);
    return paginar(filtrados, consulta.pagina, consulta.tamano);
  },

  obtener(id: unknown): PedidoAdminDto {
    const db = leerDb();
    exigirRol(db, ROLES);
    return aPedidoDto(buscarPedido(db, id));
  },

  cambiarEstado(id: unknown, entrada: unknown): PedidoAdminDto {
    const usuario = exigirRol(leerDb(), ROLES);
    const { estado } = validarEntrada(esquemaCambiarEstadoPedidoDto, entrada);
    const pedido = buscarPedido(leerDb(), id);
    if (!puedeCambiarA(pedido, estado)) {
      throw crearErrorApi(
        "TRANSICION_INVALIDA",
        "El pedido no puede pasar a ese estado desde el actual.",
      );
    }
    const momento = ahora().toISOString();
    const actualizado: PedidoDb = {
      ...pedido,
      estado,
      historialEstados: [
        ...pedido.historialEstados,
        { estado, en: momento, usuarioId: usuario.id },
      ],
    };
    reemplazarPedido(actualizado);
    return aPedidoDto(actualizado);
  },

  contadoresPorEstado(entrada: unknown): ContadoresPorEtapaDto {
    const db = leerDb();
    exigirRol(db, ROLES);
    const { dia: diaEntrada } = validarEntrada(esquemaConsultaContadoresPedidosDto, entrada ?? {});
    const dia = diaDe(diaEntrada);
    const delDia = db.pedidos.filter((pedido) => pedido.dia === dia);
    return {
      dia,
      total: delDia.length,
      porEtapa: ETAPAS_PEDIDO.map((etapa) => ({
        etapa,
        cantidad: delDia.filter((pedido) => calcularEtapa(pedido) === etapa).length,
      })),
    };
  },
};
