import { z } from "zod";
import { esquemaConsultaPagina, esquemaDiaIso, esquemaPaginaDe } from "./comun.contrato";

export const TIPOS_COMPONENTE_PRODUCCION = ["plato", "carbohidrato", "ensalada", "bebida"] as const;

export const esquemaTipoComponenteProduccionDto = z.enum(TIPOS_COMPONENTE_PRODUCCION);

export const esquemaComponenteProduccionDto = z.object({
  tipo: esquemaTipoComponenteProduccionDto,
  nombre: z.string().min(1).max(80),
  porciones: z.number().int().min(0),
  gramosTotales: z.number().int().min(0),
  gramosPendientes: z.number().int().min(0),
});

export const esquemaProduccionDelDiaDto = z.object({
  dia: esquemaDiaIso,
  porcionesAPreparar: z.number().int().min(0),
  porcionesPreparadas: z.number().int().min(0),
  platosDelDia: z.array(z.string().min(1).max(80)).max(200),
  componentes: esquemaPaginaDe(esquemaComponenteProduccionDto),
});

export const esquemaConsultaProduccionDto = esquemaConsultaPagina.extend({
  dia: esquemaDiaIso.optional(),
  plato: z.string().trim().min(1).max(80).optional(),
});

export type TipoComponenteProduccionDto = z.infer<typeof esquemaTipoComponenteProduccionDto>;
export type ComponenteProduccionDto = z.infer<typeof esquemaComponenteProduccionDto>;
export type ProduccionDelDiaDto = z.infer<typeof esquemaProduccionDelDiaDto>;
export type ConsultaProduccionDto = z.input<typeof esquemaConsultaProduccionDto>;
