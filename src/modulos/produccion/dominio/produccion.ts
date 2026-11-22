import { z } from "zod";
import type { Pagina } from "@/shared/utils/pagination";

export const TAMANO_PAGINA_PRODUCCION = 10;
export const TIPOS_COMPONENTE = ["plato", "carbohidrato", "ensalada", "bebida"] as const;

export type TipoComponente = (typeof TIPOS_COMPONENTE)[number];

export interface ComponenteProduccion {
  tipo: TipoComponente;
  nombre: string;
  porciones: number;
  gramosTotales: number;
  gramosPendientes: number;
}

export interface ProduccionDelDia {
  dia: string;
  porcionesAPreparar: number;
  porcionesPreparadas: number;
  platosDelDia: string[];
  componentes: Pagina<ComponenteProduccion>;
}

export interface FiltroProduccion {
  plato: string | null;
  pagina: number;
}

export const esquemaFiltroProduccion = z.object({
  plato: z.string().trim().min(1).max(80).nullable(),
  pagina: z.number().int().min(1),
});

export function porcentajePreparado(
  produccion: Pick<ProduccionDelDia, "porcionesAPreparar" | "porcionesPreparadas">,
): number {
  if (produccion.porcionesAPreparar === 0) return 0;
  return Math.round((produccion.porcionesPreparadas / produccion.porcionesAPreparar) * 100);
}
