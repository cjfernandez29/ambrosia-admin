import { z } from "zod";
import { esquemaId } from "./comun.contrato";

export const COSTO_MAXIMO_ZONA_CENTIMOS = 5000;
export const MAXIMO_FRANJAS = 12;
export const MAXIMO_ZONAS = 20;

export const ENTREGAS_INMEDIATAS = ["25-35", "35-45", "45-60"] as const;
export const METODOS_PAGO = ["yape", "plin", "transferencia"] as const;
export const ESTADOS_PUNTO_RECOJO = ["activo", "proximamente"] as const;

export const esquemaHoraDto = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/);

export const esquemaHorarioPedidosDto = z
  .object({
    horaInicio: esquemaHoraDto,
    horaFin: esquemaHoraDto,
    entregaInmediataMin: z.enum(ENTREGAS_INMEDIATAS),
  })
  .refine((horario) => horario.horaFin > horario.horaInicio, {
    path: ["horaFin"],
    message: "La hora de fin debe ser posterior a la de inicio.",
  });

export const esquemaFranjaDto = z
  .object({
    id: esquemaId,
    inicio: esquemaHoraDto,
    fin: esquemaHoraDto,
    activa: z.boolean(),
  })
  .refine((franja) => franja.fin > franja.inicio, {
    path: ["fin"],
    message: "La franja debe terminar después de empezar.",
  });

export const esquemaZonaDto = z.object({
  id: esquemaId,
  nombre: z.string().trim().min(2).max(60),
  costoCentimos: z.number().int().min(0).max(COSTO_MAXIMO_ZONA_CENTIMOS),
  activa: z.boolean(),
});

export const esquemaPuntoRecojoDto = z.object({
  id: esquemaId,
  nombre: z.string().trim().min(2).max(60),
  direccion: z.string().trim().min(2).max(160),
  estado: z.enum(ESTADOS_PUNTO_RECOJO),
});

export const esquemaMetodoPagoDto = z.object({
  id: z.enum(METODOS_PAGO),
  nombre: z.string().trim().min(2).max(40),
  nota: z.string().trim().max(160),
  activo: z.boolean(),
});

export const esquemaGuardarFranjasDto = z.object({
  franjas: z
    .array(esquemaFranjaDto)
    .min(1)
    .max(MAXIMO_FRANJAS)
    .refine((franjas) => franjas.some((franja) => franja.activa), {
      message: "Debe haber al menos una franja activa.",
    })
    .refine((franjas) => new Set(franjas.map(({ id }) => id)).size === franjas.length, {
      message: "Hay franjas repetidas.",
    }),
});

export const esquemaGuardarZonasDto = z.object({
  zonas: z
    .array(esquemaZonaDto)
    .min(1)
    .max(MAXIMO_ZONAS)
    .refine((zonas) => new Set(zonas.map(({ id }) => id)).size === zonas.length, {
      message: "Hay zonas repetidas.",
    }),
});

export const esquemaGuardarMetodosPagoDto = z.object({
  metodosPago: z
    .array(esquemaMetodoPagoDto)
    .min(1)
    .max(METODOS_PAGO.length)
    .refine((metodos) => metodos.some((metodo) => metodo.activo), {
      message: "Debe haber al menos un método de pago activo.",
    })
    .refine((metodos) => new Set(metodos.map(({ id }) => id)).size === metodos.length, {
      message: "Hay métodos repetidos.",
    }),
});

export const esquemaConfiguracionDto = z.object({
  pedidos: esquemaHorarioPedidosDto,
  franjas: z.array(esquemaFranjaDto).max(MAXIMO_FRANJAS),
  zonas: z.array(esquemaZonaDto).max(MAXIMO_ZONAS),
  puntosRecojo: z.array(esquemaPuntoRecojoDto).max(10),
  metodosPago: z.array(esquemaMetodoPagoDto).max(METODOS_PAGO.length),
});

export type HorarioPedidosDto = z.infer<typeof esquemaHorarioPedidosDto>;
export type FranjaDto = z.infer<typeof esquemaFranjaDto>;
export type ZonaDto = z.infer<typeof esquemaZonaDto>;
export type PuntoRecojoDto = z.infer<typeof esquemaPuntoRecojoDto>;
export type MetodoPagoDto = z.infer<typeof esquemaMetodoPagoDto>;
export type GuardarFranjasDto = z.infer<typeof esquemaGuardarFranjasDto>;
export type GuardarZonasDto = z.infer<typeof esquemaGuardarZonasDto>;
export type GuardarMetodosPagoDto = z.infer<typeof esquemaGuardarMetodosPagoDto>;
export type ConfiguracionDto = z.infer<typeof esquemaConfiguracionDto>;
