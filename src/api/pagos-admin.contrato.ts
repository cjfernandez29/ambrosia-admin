import { z } from "zod";
import {
  esquemaConsultaPagina,
  esquemaDiaIso,
  esquemaFechaIso,
  esquemaId,
  esquemaPaginaDe,
} from "./comun.contrato";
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
  tieneCaptura: z.boolean(),
});

export const esquemaConsultaPagosPendientesDto = esquemaConsultaPagina;

export const esquemaPaginaPagosPendientesDto = esquemaPaginaDe(esquemaPagoPendienteDto);

export const LONGITUD_MAXIMA_CAPTURA = 20000;

export const esquemaCapturaPagoDto = z.object({
  pedidoId: esquemaId,
  capturaUrl: z.string().min(1).max(LONGITUD_MAXIMA_CAPTURA),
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
export type CapturaPagoDto = z.infer<typeof esquemaCapturaPagoDto>;
export type ConsultaPagosPendientesDto = z.input<typeof esquemaConsultaPagosPendientesDto>;
export type PagoConfirmadoDto = z.infer<typeof esquemaPagoConfirmadoDto>;
export type PagoResueltoDto = z.infer<typeof esquemaPagoResueltoDto>;
export type RechazarPagoDto = z.input<typeof esquemaRechazarPagoDto>;
export type ConsultaPagosConfirmadosDto = z.input<typeof esquemaConsultaPagosConfirmadosDto>;
