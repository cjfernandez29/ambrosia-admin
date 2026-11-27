import {
  crearErrorApi,
  esquemaConsultaPagosConfirmadosDto,
  esquemaConsultaPagosPendientesDto,
  esquemaId,
  esquemaRechazarPagoDto,
  type CapturaPagoDto,
  type PagoConfirmadoDto,
  type PagoPendienteDto,
  type PagoResueltoDto,
  type PaginaDto,
} from "@/api";
import { leerDb, type PedidoDb } from "../db";
import { exigirRol } from "../reglas/permisos";
import { ahora, paginar, validarEntrada } from "../utils";
import { buscarPedido, diaDe, reemplazarPedido } from "./pedidos";

const ROLES = ["administrador"] as const;
const MENSAJE_RESUELTO = "El pago ya fue resuelto por otra persona.";

function exigirPendiente(pedido: PedidoDb): void {
  if (pedido.estado !== "recibido" || pedido.pago.estado !== "por_confirmar") {
    throw crearErrorApi("CONFLICTO", MENSAJE_RESUELTO);
  }
}

function aResuelto(pedido: PedidoDb): PagoResueltoDto {
  return {
    pedidoId: pedido.id,
    codigo: pedido.codigo,
    estado: pedido.pago.estado === "confirmado" ? "confirmado" : "rechazado",
  };
}

export const handlerPagos = {
  pendientes(entrada?: unknown): PaginaDto<PagoPendienteDto> {
    const db = leerDb();
    exigirRol(db, ROLES);
    const consulta = validarEntrada(esquemaConsultaPagosPendientesDto, entrada ?? {});
    const pendientes = db.pedidos
      .filter((pedido) => pedido.estado === "recibido" && pedido.pago.estado === "por_confirmar")
      .sort((a, b) => a.creadoEn.localeCompare(b.creadoEn))
      .map((pedido) => ({
        pedidoId: pedido.id,
        codigo: pedido.codigo,
        hora: pedido.creadoEn,
        cliente: pedido.cliente.nombre,
        plato: pedido.plato.nombre,
        metodo: pedido.pago.metodo,
        montoCentimos: pedido.pago.montoCentimos,
        tieneCaptura: pedido.pago.capturaUrl !== null,
      }));
    return paginar(pendientes, consulta.pagina, consulta.tamano);
  },

  captura(pedidoId: unknown): CapturaPagoDto {
    const db = leerDb();
    exigirRol(db, ROLES);
    const pedido = buscarPedido(db, validarEntrada(esquemaId, pedidoId));
    const pendiente = pedido.estado === "recibido" && pedido.pago.estado === "por_confirmar";
    if (!pendiente || pedido.pago.capturaUrl === null) {
      throw crearErrorApi("NO_ENCONTRADO", "El pago no tiene captura por revisar.");
    }
    return { pedidoId: pedido.id, capturaUrl: pedido.pago.capturaUrl };
  },

  confirmar(pedidoId: unknown): PagoResueltoDto {
    const usuario = exigirRol(leerDb(), ROLES);
    const pedido = buscarPedido(leerDb(), validarEntrada(esquemaId, pedidoId));
    exigirPendiente(pedido);
    const actualizado: PedidoDb = {
      ...pedido,
      pago: {
        ...pedido.pago,
        estado: "confirmado",
        resueltoPorId: usuario.id,
        resueltoEn: ahora().toISOString(),
        motivoRechazo: null,
      },
    };
    reemplazarPedido(actualizado);
    return aResuelto(actualizado);
  },

  rechazar(pedidoId: unknown, entrada: unknown): PagoResueltoDto {
    const usuario = exigirRol(leerDb(), ROLES);
    const { motivo } = validarEntrada(esquemaRechazarPagoDto, entrada ?? {});
    const pedido = buscarPedido(leerDb(), validarEntrada(esquemaId, pedidoId));
    exigirPendiente(pedido);
    const actualizado: PedidoDb = {
      ...pedido,
      pago: {
        ...pedido.pago,
        estado: "rechazado",
        resueltoPorId: usuario.id,
        resueltoEn: ahora().toISOString(),
        motivoRechazo: motivo || null,
      },
    };
    reemplazarPedido(actualizado);
    return aResuelto(actualizado);
  },

  confirmados(entrada: unknown): PaginaDto<PagoConfirmadoDto> {
    const db = leerDb();
    exigirRol(db, ROLES);
    const consulta = validarEntrada(esquemaConsultaPagosConfirmadosDto, entrada ?? {});
    const dia = diaDe(consulta.dia);
    const filtrados = db.pedidos
      .filter((pedido) => pedido.dia === dia && pedido.pago.estado === "confirmado")
      .sort((a, b) => b.codigo.localeCompare(a.codigo))
      .map((pedido) => ({
        pedidoId: pedido.id,
        codigo: pedido.codigo,
        cliente: pedido.cliente.nombre,
        metodo: pedido.pago.metodo,
        totalCentimos: pedido.totalCentimos,
      }));
    return paginar(filtrados, consulta.pagina, consulta.tamano);
  },
};
