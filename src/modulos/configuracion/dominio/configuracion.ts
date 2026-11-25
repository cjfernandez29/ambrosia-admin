import { z } from "zod";
import { esHoraValida, minutosDelDia } from "@/shared/utils/dates";

export const COSTO_MAXIMO_ZONA_CENTIMOS = 5000;
export const MAXIMO_FRANJAS = 12;
export const MAXIMO_ZONAS = 20;
export const MAXIMO_PUNTOS_RECOJO = 10;
export const MAXIMO_METODOS_PAGO = 10;

export const ENTREGAS_INMEDIATAS = ["25-35", "35-45", "45-60"] as const;
export const ESTADOS_PUNTO_RECOJO = ["activo", "proximamente"] as const;

export type EntregaInmediata = (typeof ENTREGAS_INMEDIATAS)[number];
export type EstadoPuntoRecojo = (typeof ESTADOS_PUNTO_RECOJO)[number];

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
  estado: EstadoPuntoRecojo;
}

export interface MetodoPago {
  id: string;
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

type SinIdObligatorio<T extends { id: string }> = Omit<T, "id"> & { id?: string | undefined };

export type FranjaEditable = SinIdObligatorio<Franja>;
export type ZonaEditable = SinIdObligatorio<Zona>;
export type PuntoRecojoEditable = SinIdObligatorio<PuntoRecojo>;
export type MetodoPagoEditable = SinIdObligatorio<MetodoPago>;

const esquemaHora = z.string().refine(esHoraValida, "Escribe una hora válida.");
const esquemaIdOpcional = z
  .string()
  .regex(/^[a-z0-9-]{1,64}$/)
  .optional();

function sinRepetir(textos: readonly string[]): boolean {
  const normalizados = textos.map((texto) => texto.trim().toLowerCase());
  return new Set(normalizados).size === normalizados.length;
}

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
  .object({ id: esquemaIdOpcional, inicio: esquemaHora, fin: esquemaHora, activa: z.boolean() })
  .refine((franja) => franja.fin > franja.inicio, {
    path: ["fin"],
    message: "La franja debe terminar después de empezar.",
  }) satisfies z.ZodType<FranjaEditable>;

export const esquemaFranjas = z
  .array(esquemaFranja)
  .min(1, "Deja al menos una franja.")
  .max(MAXIMO_FRANJAS, `Puedes tener hasta ${MAXIMO_FRANJAS} franjas.`)
  .refine((franjas) => franjas.some((franja) => franja.activa), {
    message: "Deja al menos una franja activa.",
  })
  .refine((franjas) => sinRepetir(franjas.map(({ inicio, fin }) => `${inicio}-${fin}`)), {
    message: "Hay dos franjas con el mismo horario.",
  });

export const esquemaZona = z.object({
  id: esquemaIdOpcional,
  nombre: z
    .string()
    .trim()
    .min(2, "Escribe el nombre de la zona.")
    .max(60, "Usa como máximo 60 caracteres."),
  costoCentimos: z
    .number("Escribe un costo válido.")
    .int("Escribe un costo válido.")
    .min(0, "El costo no puede ser negativo.")
    .max(COSTO_MAXIMO_ZONA_CENTIMOS, "El costo máximo es S/ 50.00."),
  activa: z.boolean(),
}) satisfies z.ZodType<ZonaEditable>;

export const esquemaZonas = z
  .array(esquemaZona)
  .min(1, "Deja al menos una zona.")
  .max(MAXIMO_ZONAS, `Puedes tener hasta ${MAXIMO_ZONAS} zonas.`)
  .refine((zonas) => sinRepetir(zonas.map(({ nombre }) => nombre)), {
    message: "Hay dos zonas con el mismo nombre.",
  });

export const esquemaPuntoRecojo = z.object({
  id: esquemaIdOpcional,
  nombre: z
    .string()
    .trim()
    .min(2, "Escribe el nombre del punto.")
    .max(60, "Usa como máximo 60 caracteres."),
  direccion: z
    .string()
    .trim()
    .min(2, "Escribe la dirección.")
    .max(160, "Usa como máximo 160 caracteres."),
  estado: z.enum(ESTADOS_PUNTO_RECOJO, "Elige un estado."),
}) satisfies z.ZodType<PuntoRecojoEditable>;

export const esquemaPuntosRecojo = z
  .array(esquemaPuntoRecojo)
  .min(1, "Deja al menos un punto de recojo.")
  .max(MAXIMO_PUNTOS_RECOJO, `Puedes tener hasta ${MAXIMO_PUNTOS_RECOJO} puntos de recojo.`)
  .refine((puntos) => sinRepetir(puntos.map(({ nombre }) => nombre)), {
    message: "Hay dos puntos de recojo con el mismo nombre.",
  });

export const esquemaMetodoPago = z.object({
  id: esquemaIdOpcional,
  nombre: z
    .string()
    .trim()
    .min(2, "Escribe el nombre del método.")
    .max(40, "Usa como máximo 40 caracteres."),
  nota: z.string().trim().max(160, "Usa como máximo 160 caracteres."),
  activo: z.boolean(),
}) satisfies z.ZodType<MetodoPagoEditable>;

export const esquemaMetodosPago = z
  .array(esquemaMetodoPago)
  .min(1, "Deja al menos un método de pago.")
  .max(MAXIMO_METODOS_PAGO, `Puedes tener hasta ${MAXIMO_METODOS_PAGO} métodos de pago.`)
  .refine((metodos) => metodos.some((metodo) => metodo.activo), {
    message: "Deja al menos un método de pago activo.",
  })
  .refine((metodos) => sinRepetir(metodos.map(({ nombre }) => nombre)), {
    message: "Hay dos métodos de pago con el mismo nombre.",
  });

export const DURACION_FRANJA_MIN = 30;

const MINUTOS_DEL_DIA = 24 * 60;

function aHora(minutos: number): string {
  const horas = String(Math.floor(minutos / 60)).padStart(2, "0");
  return `${horas}:${String(minutos % 60).padStart(2, "0")}`;
}

export function horarioDeFranjaNueva(
  franjas: readonly Pick<Franja, "fin">[],
): Pick<Franja, "inicio" | "fin"> {
  const ultimoFin = franjas
    .map(({ fin }) => fin)
    .filter(esHoraValida)
    .sort()
    .at(-1);
  if (!ultimoFin) return { inicio: "12:00", fin: aHora(12 * 60 + DURACION_FRANJA_MIN) };
  const inicio = minutosDelDia(ultimoFin);
  const fin = inicio + DURACION_FRANJA_MIN;
  if (fin >= MINUTOS_DEL_DIA) return { inicio: "", fin: "" };
  return { inicio: aHora(inicio), fin: aHora(fin) };
}
