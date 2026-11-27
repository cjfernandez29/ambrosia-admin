import { z } from "zod";
import {
  esquemaConsultaPagina,
  esquemaDiaIso,
  esquemaFechaIso,
  esquemaId,
  esquemaPaginaDe,
} from "./comun.contrato";
import { esquemaTelefonoDto, esquemaTipoEntregaDto } from "./pedidos-admin.contrato";

const esquemaCodigo = z.string().regex(/^AM-\d{4,}$/);

export const esquemaPedidoListoDto = z.object({
  id: esquemaId,
  codigo: esquemaCodigo,
  franja: z.string().min(1).max(40),
  tipoEntrega: esquemaTipoEntregaDto,
  cliente: z.string().trim().min(2).max(80),
  plato: z.string().min(1).max(80),
  direccion: z.string().trim().max(200).nullable(),
  referencia: z.string().trim().max(200).nullable(),
  nota: z.string().trim().max(300).nullable(),
});

export const esquemaRepartidorDto = z.object({
  id: esquemaId,
  nombre: z.string().trim().min(2).max(80),
});

export const esquemaConsultaRepartidoresDto = z.object({
  activos: z.enum(["true", "false"]).optional(),
});

export const esquemaAsignarRepartidorDto = z.object({ repartidorId: esquemaId });

export const esquemaEntregaResueltaDto = z.object({
  id: esquemaId,
  codigo: esquemaCodigo,
  estado: z.enum(["en_camino", "entregado"]),
});

export const esquemaEntregaRepartidorDto = z.object({
  id: esquemaId,
  codigo: esquemaCodigo,
  estado: z.enum(["en_camino", "entregado"]),
  cliente: z.object({
    nombre: z.string().trim().min(2).max(80),
    telefono: esquemaTelefonoDto,
  }),
  plato: z.string().min(1).max(80),
  direccion: z.string().trim().max(200).nullable(),
  referencia: z.string().trim().max(200).nullable(),
});

export const esquemaMisEntregasDto = z.object({
  dia: esquemaDiaIso,
  porEntregar: z.number().int().min(0),
  entregadosHoy: z.number().int().min(0),
  entregas: esquemaPaginaDe(esquemaEntregaRepartidorDto),
});

export const esquemaConsultaMisEntregasDto = esquemaConsultaPagina.extend({
  dia: esquemaDiaIso.optional(),
});

export type PedidoListoDto = z.infer<typeof esquemaPedidoListoDto>;
export type RepartidorDto = z.infer<typeof esquemaRepartidorDto>;
export type AsignarRepartidorDto = z.input<typeof esquemaAsignarRepartidorDto>;
export type EntregaResueltaDto = z.infer<typeof esquemaEntregaResueltaDto>;
export type EntregaRepartidorDto = z.infer<typeof esquemaEntregaRepartidorDto>;
export type MisEntregasDto = z.infer<typeof esquemaMisEntregasDto>;
export type ConsultaMisEntregasDto = z.input<typeof esquemaConsultaMisEntregasDto>;

export const esquemaConsultaPedidosAsignadosDto = esquemaConsultaPagina.extend({
  dia: esquemaDiaIso.optional(),
  repartidorId: esquemaId.optional(),
});

export const esquemaPedidoAsignadoDto = z.object({
  id: esquemaId,
  codigo: esquemaCodigo,
  franja: z.string().min(1).max(40),
  cliente: z.string().trim().min(2).max(80),
  plato: z.string().min(1).max(80),
  direccion: z.string().trim().max(200).nullable(),
  repartidor: esquemaRepartidorDto,
  estado: z.enum(["en_camino", "entregado"]),
  asignadoEn: esquemaFechaIso,
  entregadoEn: esquemaFechaIso.nullable(),
});

export const esquemaResumenRepartidorDto = esquemaRepartidorDto.extend({
  enCamino: z.number().int().min(0),
  entregados: z.number().int().min(0),
});

export const esquemaPedidosAsignadosDto = z.object({
  dia: esquemaDiaIso,
  enCamino: z.number().int().min(0),
  entregados: z.number().int().min(0),
  repartidores: z.array(esquemaResumenRepartidorDto).max(100),
  pedidos: esquemaPaginaDe(esquemaPedidoAsignadoDto),
});

export type ConsultaPedidosAsignadosDto = z.input<typeof esquemaConsultaPedidosAsignadosDto>;
export type PedidoAsignadoDto = z.infer<typeof esquemaPedidoAsignadoDto>;
export type ResumenRepartidorDto = z.infer<typeof esquemaResumenRepartidorDto>;
export type PedidosAsignadosDto = z.infer<typeof esquemaPedidosAsignadosDto>;
