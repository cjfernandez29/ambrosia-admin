import { z } from "zod";
import { esquemaDiaIso } from "./comun.contrato";
import { esquemaEtapaPedidoDto } from "./pedidos-admin.contrato";

export const esquemaContadoresDto = z.object({
  pagosPorConfirmar: z.number().int().min(0).optional(),
  porPreparar: z.number().int().min(0).optional(),
  listos: z.number().int().min(0).optional(),
});

export const esquemaResumenDiaDto = z.object({
  dia: esquemaDiaIso,
  pedidos: z.number().int().min(0),
  entregados: z.number().int().min(0),
  ventasCentimos: z.number().int().min(0),
  pagosPorConfirmar: z.number().int().min(0),
  porEstado: z.array(
    z.object({ estado: esquemaEtapaPedidoDto, cantidad: z.number().int().min(0) }),
  ),
  porFranja: z
    .array(z.object({ franja: z.string().min(1).max(40), cantidad: z.number().int().min(0) }))
    .max(30),
  platosMasPedidos: z
    .array(z.object({ plato: z.string().min(1).max(80), cantidad: z.number().int().min(1) }))
    .max(4),
  contadores: esquemaContadoresDto,
});

export const esquemaConsultaResumenDiaDto = z.object({ dia: esquemaDiaIso.optional() });

export type ResumenDiaDto = z.infer<typeof esquemaResumenDiaDto>;
export type ContadoresDto = z.infer<typeof esquemaContadoresDto>;
