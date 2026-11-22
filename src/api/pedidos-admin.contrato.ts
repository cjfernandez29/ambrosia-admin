import { z } from "zod";
import { esquemaConsultaPagina, esquemaDiaIso, esquemaFechaIso, esquemaId } from "./comun.contrato";
import { METODOS_PAGO } from "./configuracion.contrato";

export const ESTADOS_PEDIDO = [
  "recibido",
  "en_cocina",
  "en_camino",
  "listo_para_recoger",
  "entregado",
] as const;
export const ESTADOS_PAGO = ["por_confirmar", "confirmado", "rechazado"] as const;
export const TIPOS_ENTREGA = ["delivery", "recojo"] as const;
export const ETAPAS_PEDIDO = [
  "pago_por_confirmar",
  "pago_rechazado",
  "por_preparar",
  "en_cocina",
  "listo_para_entregar",
  "en_camino",
  "entregado",
] as const;

export const esquemaEstadoPedidoDto = z.enum(ESTADOS_PEDIDO);
export const esquemaEstadoPagoDto = z.enum(ESTADOS_PAGO);
export const esquemaTipoEntregaDto = z.enum(TIPOS_ENTREGA);
export const esquemaEtapaPedidoDto = z.enum(ETAPAS_PEDIDO);
export const esquemaMetodoPagoPedidoDto = z.enum(METODOS_PAGO);

export const esquemaItemPorcionDto = z.object({
  nombre: z.string().trim().min(1).max(80),
  gramos: z.number().int().min(0).max(5000),
});

export const esquemaTelefonoDto = z.string().regex(/^\+?\d{6,15}$/);

export const esquemaClientePedidoDto = z.object({
  id: esquemaId,
  nombre: z.string().trim().min(2).max(80),
  telefono: esquemaTelefonoDto,
});

export const esquemaPlatoPedidoDto = z.object({
  nombre: z.string().trim().min(1).max(80),
  gramos: z.number().int().min(0).max(5000),
  carbohidrato: esquemaItemPorcionDto,
  bebida: esquemaItemPorcionDto.nullable(),
  ensalada: esquemaItemPorcionDto.nullable(),
  cubiertos: z.boolean(),
  extras: z.array(z.string().trim().min(1).max(60)).max(10),
});

export const esquemaPagoPedidoDto = z.object({
  metodo: esquemaMetodoPagoPedidoDto,
  montoCentimos: z.number().int().min(0),
  numeroOperacion: z.string().trim().max(40).nullable(),
  capturaUrl: z.string().max(20000).nullable(),
  estado: esquemaEstadoPagoDto,
});

export const esquemaCambioEstadoDto = z.object({
  estado: esquemaEstadoPedidoDto,
  en: esquemaFechaIso,
  usuarioId: esquemaId.nullable(),
});

export const esquemaPedidoAdminDto = z.object({
  id: esquemaId,
  codigo: z.string().regex(/^AM-\d{4,}$/),
  dia: esquemaDiaIso,
  creadoEn: esquemaFechaIso,
  cliente: esquemaClientePedidoDto,
  alergias: z.array(z.string().trim().min(1).max(60)).max(30),
  nota: z.string().trim().max(300).nullable(),
  plato: esquemaPlatoPedidoDto,
  tipoEntrega: esquemaTipoEntregaDto,
  franja: z.string().min(1).max(40),
  direccion: z.string().trim().max(200).nullable(),
  referencia: z.string().trim().max(200).nullable(),
  repartidor: z.object({ id: esquemaId, nombre: z.string().min(2).max(80) }).nullable(),
  pago: esquemaPagoPedidoDto,
  estado: esquemaEstadoPedidoDto,
  listoEnCocinaEn: esquemaFechaIso.nullable(),
  totalCentimos: z.number().int().min(0),
  historialEstados: z.array(esquemaCambioEstadoDto).max(20),
});

export const esquemaConsultaPedidosAdminDto = esquemaConsultaPagina.extend({
  dia: esquemaDiaIso.optional(),
  estado: esquemaEtapaPedidoDto.optional(),
  q: z.string().trim().max(80).optional(),
});

export const esquemaConsultaContadoresPedidosDto = z.object({ dia: esquemaDiaIso.optional() });

export const esquemaCambiarEstadoPedidoDto = z.object({ estado: esquemaEstadoPedidoDto });

export const esquemaContadoresPorEtapaDto = z.object({
  dia: esquemaDiaIso,
  total: z.number().int().min(0),
  porEtapa: z.array(z.object({ etapa: esquemaEtapaPedidoDto, cantidad: z.number().int().min(0) })),
});

export type EstadoPedidoDto = z.infer<typeof esquemaEstadoPedidoDto>;
export type EstadoPagoDto = z.infer<typeof esquemaEstadoPagoDto>;
export type TipoEntregaDto = z.infer<typeof esquemaTipoEntregaDto>;
export type EtapaPedidoDto = z.infer<typeof esquemaEtapaPedidoDto>;
export type ItemPorcionDto = z.infer<typeof esquemaItemPorcionDto>;
export type PagoPedidoDto = z.infer<typeof esquemaPagoPedidoDto>;
export type CambioEstadoDto = z.infer<typeof esquemaCambioEstadoDto>;
export type PedidoAdminDto = z.infer<typeof esquemaPedidoAdminDto>;
export type ConsultaPedidosAdminDto = z.input<typeof esquemaConsultaPedidosAdminDto>;
export type ContadoresPorEtapaDto = z.infer<typeof esquemaContadoresPorEtapaDto>;
