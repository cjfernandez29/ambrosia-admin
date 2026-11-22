import { z } from "zod";
import { esquemaConsultaPagina, esquemaDiaIso, esquemaFechaIso, esquemaId } from "./comun.contrato";
import { esquemaMetodoPagoPedidoDto } from "./pedidos-admin.contrato";

export const LONGITUD_MAXIMA_MOTIVO = 200;

const esquemaCodigoPedido = z.string().regex(/^AM-\d{4,}$/);

export const esquemaPagoPendienteDto = z.object({
  pedidoId: esquemaId,
  codigo: esquemaCodigoPedido,
  hora: esquemaFechaIso,
  cliente: z.string().trim().min(2).max(80),
  plato: z.string().min(1).max(80),
  metodo: esquemaMetodoPagoPedidoDto,
  montoCentimos: z.number().int().min(0),
  numeroOperacion: z.string().trim().max(40).nullable(),
  capturaUrl: z.string().max(20000).nullable(),
});

export const esquemaPagoConfirmadoDto = z.object({
  pedidoId: esquemaId,
  codigo: esquemaCodigoPedido,
  cliente: z.string().trim().min(2).max(80),
  metodo: esquemaMetodoPagoPedidoDto,
  totalCentimos: z.number().int().min(0),
});

export const esquemaPagoResueltoDto = z.object({
  pedidoId: esquemaId,
  codigo: esquemaCodigoPedido,
  estado: z.enum(["confirmado", "rechazado"]),
});

export const esquemaRechazarPagoDto = z.object({
  motivo: z.string().trim().max(LONGITUD_MAXIMA_MOTIVO).optional(),
});

export const esquemaConsultaPagosConfirmadosDto = esquemaConsultaPagina.extend({
  dia: esquemaDiaIso.optional(),
});

export type PagoPendienteDto = z.infer<typeof esquemaPagoPendienteDto>;
export type PagoConfirmadoDto = z.infer<typeof esquemaPagoConfirmadoDto>;
export type PagoResueltoDto = z.infer<typeof esquemaPagoResueltoDto>;
export type RechazarPagoDto = z.input<typeof esquemaRechazarPagoDto>;
export type ConsultaPagosConfirmadosDto = z.input<typeof esquemaConsultaPagosConfirmadosDto>;
