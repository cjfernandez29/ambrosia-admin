import { z } from "zod";
import { esquemaDiaIso, esquemaId } from "./comun.contrato";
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
  entregas: z.array(esquemaEntregaRepartidorDto).max(200),
});

export const esquemaConsultaMisEntregasDto = z.object({ dia: esquemaDiaIso.optional() });

export type PedidoListoDto = z.infer<typeof esquemaPedidoListoDto>;
export type RepartidorDto = z.infer<typeof esquemaRepartidorDto>;
export type AsignarRepartidorDto = z.input<typeof esquemaAsignarRepartidorDto>;
export type EntregaResueltaDto = z.infer<typeof esquemaEntregaResueltaDto>;
export type EntregaRepartidorDto = z.infer<typeof esquemaEntregaRepartidorDto>;
export type MisEntregasDto = z.infer<typeof esquemaMisEntregasDto>;
