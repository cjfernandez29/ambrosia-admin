import { z } from "zod";
import { esHoraValida } from "@/shared/utils/dates";

export const COSTO_MAXIMO_ZONA_CENTIMOS = 5000;

export const ENTREGAS_INMEDIATAS = ["25-35", "35-45", "45-60"] as const;
export const IDS_METODO_PAGO = ["yape", "plin", "transferencia"] as const;

export type EntregaInmediata = (typeof ENTREGAS_INMEDIATAS)[number];
export type IdMetodoPago = (typeof IDS_METODO_PAGO)[number];

export interface HorarioPedidos {
  horaInicio: string;
  horaFin: string;
  entregaInmediataMin: EntregaInmediata;
}

export interface Franja {
  id: string;
  inicio: string;
  fin: string;
  activa: boolean;
}

export interface Zona {
  id: string;
  nombre: string;
  costoCentimos: number;
  activa: boolean;
}

export interface PuntoRecojo {
  id: string;
  nombre: string;
  direccion: string;
  estado: "activo" | "proximamente";
}

export interface MetodoPago {
  id: IdMetodoPago;
  nombre: string;
  nota: string;
  activo: boolean;
}

export interface Configuracion {
  pedidos: HorarioPedidos;
  franjas: Franja[];
  zonas: Zona[];
  puntosRecojo: PuntoRecojo[];
  metodosPago: MetodoPago[];
}

const esquemaHora = z.string().refine(esHoraValida, "Escribe una hora válida.");
const esquemaId = z.string().regex(/^[a-z0-9-]{1,64}$/);

export const esquemaHorarioPedidos = z
  .object({
    horaInicio: esquemaHora,
    horaFin: esquemaHora,
    entregaInmediataMin: z.enum(ENTREGAS_INMEDIATAS, "Elige un tiempo de entrega."),
  })
  .refine((horario) => horario.horaFin > horario.horaInicio, {
    path: ["horaFin"],
    message: "La hora de fin debe ser posterior a la de inicio.",
  }) satisfies z.ZodType<HorarioPedidos>;

export const esquemaFranja = z
  .object({ id: esquemaId, inicio: esquemaHora, fin: esquemaHora, activa: z.boolean() })
  .refine((franja) => franja.fin > franja.inicio, {
    path: ["fin"],
    message: "La franja debe terminar después de empezar.",
  }) satisfies z.ZodType<Franja>;

export const esquemaFranjas = z
  .array(esquemaFranja)
  .min(1)
  .max(12)
  .refine((franjas) => franjas.some((franja) => franja.activa), {
    message: "Deja al menos una franja activa.",
  });

export const esquemaZona = z.object({
  id: esquemaId,
  nombre: z.string().trim().min(2, "Escribe el nombre de la zona.").max(60),
  costoCentimos: z
    .number("Escribe un costo válido.")
    .int()
    .min(0, "El costo no puede ser negativo.")
    .max(COSTO_MAXIMO_ZONA_CENTIMOS, "El costo máximo es S/ 50.00."),
  activa: z.boolean(),
}) satisfies z.ZodType<Zona>;

export const esquemaZonas = z.array(esquemaZona).min(1).max(20);

export const esquemaMetodoPago = z.object({
  id: z.enum(IDS_METODO_PAGO),
  nombre: z.string().trim().min(2).max(40),
  nota: z.string().trim().max(160),
  activo: z.boolean(),
}) satisfies z.ZodType<MetodoPago>;

export const esquemaMetodosPago = z
  .array(esquemaMetodoPago)
  .min(1)
  .max(IDS_METODO_PAGO.length)
  .refine((metodos) => metodos.some((metodo) => metodo.activo), {
    message: "Deja al menos un método de pago activo.",
  });
