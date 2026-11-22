import { z } from "zod";
import { esquemaConsultaPagina, esquemaFechaIso, esquemaId } from "./comun.contrato";

export const SEXOS_CLIENTE = ["femenino", "masculino"] as const;
export const OBJETIVOS_CLIENTE = ["bajar_peso", "mantener_peso", "subir_peso"] as const;
export const TAMANO_PAGINA_FICHA = 5;

export const esquemaControlHoyDto = z.object({
  hecho: z.boolean(),
  almuerzoKcal: z.number().int().min(0).max(10000).nullable(),
});

export const esquemaClienteResumenDto = z.object({
  id: esquemaId,
  nombre: z.string().trim().min(2).max(80),
  registradoEn: esquemaFechaIso,
  edad: z.number().int().min(10).max(120),
  imc: z.number().min(5).max(80),
  objetivo: z.enum(OBJETIVOS_CLIENTE),
  ultimoPedidoEn: esquemaFechaIso.nullable(),
  controlHoy: esquemaControlHoyDto,
});

export const esquemaClienteFichaDto = esquemaClienteResumenDto.extend({
  sexo: z.enum(SEXOS_CLIENTE),
  tallaCm: z.number().int().min(100).max(250),
  pesoKg: z.number().min(30).max(300),
  comidasPorDia: z.number().int().min(1).max(8),
  alergias: z.array(z.string().trim().min(1).max(60)).max(30),
  noMeGusta: z.array(z.string().trim().min(1).max(60)).max(30),
});

export const esquemaComentarioClienteDto = z.object({
  fecha: esquemaFechaIso,
  texto: z.string().trim().min(1).max(500),
});

export const esquemaPedidoHistorialDto = z.object({
  codigo: z.string().regex(/^AM-\d{4,}$/),
  plato: z.string().min(1).max(80),
  fecha: esquemaFechaIso,
  totalCentimos: z.number().int().min(0),
});

export const esquemaConsultaClientesDto = esquemaConsultaPagina.extend({
  q: z.string().trim().max(80).optional(),
});

export type ControlHoyDto = z.infer<typeof esquemaControlHoyDto>;
export type ClienteResumenDto = z.infer<typeof esquemaClienteResumenDto>;
export type ClienteFichaDto = z.infer<typeof esquemaClienteFichaDto>;
export type ComentarioClienteDto = z.infer<typeof esquemaComentarioClienteDto>;
export type PedidoHistorialDto = z.infer<typeof esquemaPedidoHistorialDto>;
export type ConsultaClientesDto = z.input<typeof esquemaConsultaClientesDto>;
