import { z } from "zod";
import { esquemaId } from "./comun.contrato";
import { esquemaItemPorcionDto, esquemaTipoEntregaDto } from "./pedidos-admin.contrato";

export const ETAPAS_COCINA = ["por_preparar", "en_cocina", "listo_para_entregar"] as const;

export const esquemaEtapaCocinaDto = z.enum(ETAPAS_COCINA);

export const esquemaPedidoCocinaDto = z.object({
  id: esquemaId,
  codigo: z.string().regex(/^AM-\d{4,}$/),
  franja: z.string().min(1).max(40),
  tipoEntrega: esquemaTipoEntregaDto,
  cliente: z.string().trim().min(2).max(80),
  alergias: z.array(z.string().trim().min(1).max(60)).max(30),
  nota: z.string().trim().max(300).nullable(),
  plato: esquemaItemPorcionDto,
  carbohidrato: esquemaItemPorcionDto,
  bebida: esquemaItemPorcionDto.nullable(),
  ensalada: esquemaItemPorcionDto.nullable(),
  cubiertos: z.boolean(),
  etapa: esquemaEtapaCocinaDto,
});

export const esquemaEtiquetaDto = esquemaPedidoCocinaDto.extend({
  direccion: z.string().trim().max(200).nullable(),
  referencia: z.string().trim().max(200).nullable(),
});

export const esquemaConsultaPedidosCocinaDto = z.object({
  franja: z.string().trim().min(1).max(40).optional(),
});

export type EtapaCocinaDto = z.infer<typeof esquemaEtapaCocinaDto>;
export type PedidoCocinaDto = z.infer<typeof esquemaPedidoCocinaDto>;
export type EtiquetaDto = z.infer<typeof esquemaEtiquetaDto>;
