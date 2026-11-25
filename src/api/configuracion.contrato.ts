import { z } from "zod";
import { esquemaId } from "./comun.contrato";

export const COSTO_MAXIMO_ZONA_CENTIMOS = 5000;
export const MAXIMO_FRANJAS = 12;
export const MAXIMO_ZONAS = 20;
export const MAXIMO_PUNTOS_RECOJO = 10;
export const MAXIMO_METODOS_PAGO = 10;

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

const camposFranja = {
  inicio: esquemaHoraDto,
  fin: esquemaHoraDto,
  activa: z.boolean(),
};

const camposZona = {
  nombre: z.string().trim().min(2).max(60),
  costoCentimos: z.number().int().min(0).max(COSTO_MAXIMO_ZONA_CENTIMOS),
  activa: z.boolean(),
};

const camposPuntoRecojo = {
  nombre: z.string().trim().min(2).max(60),
  direccion: z.string().trim().min(2).max(160),
  estado: z.enum(ESTADOS_PUNTO_RECOJO),
};

const camposMetodoPago = {
  nombre: z.string().trim().min(2).max(40),
  nota: z.string().trim().max(160),
  activo: z.boolean(),
};

function franjaTerminaDespues(franja: { inicio: string; fin: string }): boolean {
  return franja.fin > franja.inicio;
}

const reglaFinDeFranja = {
  path: ["fin"],
  message: "La franja debe terminar después de empezar.",
};

export const esquemaFranjaDto = z
  .object({ id: esquemaId, ...camposFranja })
  .refine(franjaTerminaDespues, reglaFinDeFranja);

export const esquemaZonaDto = z.object({ id: esquemaId, ...camposZona });

export const esquemaPuntoRecojoDto = z.object({ id: esquemaId, ...camposPuntoRecojo });

export const esquemaMetodoPagoDto = z.object({ id: esquemaId, ...camposMetodoPago });

const idOpcional = { id: esquemaId.optional() };

function idsSinRepetir(items: readonly { id?: string | undefined }[]): boolean {
  const ids = items.flatMap(({ id }) => (id ? [id] : []));
  return new Set(ids).size === ids.length;
}

function textosSinRepetir(textos: readonly string[]): boolean {
  const normalizados = textos.map((texto) => texto.trim().toLowerCase());
  return new Set(normalizados).size === normalizados.length;
}

export const esquemaGuardarFranjasDto = z.object({
  franjas: z
    .array(
      z.object({ ...idOpcional, ...camposFranja }).refine(franjaTerminaDespues, reglaFinDeFranja),
    )
    .min(1)
    .max(MAXIMO_FRANJAS)
    .refine((franjas) => franjas.some((franja) => franja.activa), {
      message: "Debe haber al menos una franja activa.",
    })
    .refine(idsSinRepetir, { message: "Hay franjas repetidas." })
    .refine((franjas) => textosSinRepetir(franjas.map(({ inicio, fin }) => `${inicio}-${fin}`)), {
      message: "Hay franjas repetidas.",
    }),
});

export const esquemaGuardarZonasDto = z.object({
  zonas: z
    .array(z.object({ ...idOpcional, ...camposZona }))
    .min(1)
    .max(MAXIMO_ZONAS)
    .refine(idsSinRepetir, { message: "Hay zonas repetidas." })
    .refine((zonas) => textosSinRepetir(zonas.map(({ nombre }) => nombre)), {
      message: "Hay zonas con el mismo nombre.",
    }),
});

export const esquemaGuardarPuntosRecojoDto = z.object({
  puntosRecojo: z
    .array(z.object({ ...idOpcional, ...camposPuntoRecojo }))
    .min(1)
    .max(MAXIMO_PUNTOS_RECOJO)
    .refine(idsSinRepetir, { message: "Hay puntos de recojo repetidos." })
    .refine((puntos) => textosSinRepetir(puntos.map(({ nombre }) => nombre)), {
      message: "Hay puntos de recojo con el mismo nombre.",
    }),
});

export const esquemaGuardarMetodosPagoDto = z.object({
  metodosPago: z
    .array(z.object({ ...idOpcional, ...camposMetodoPago }))
    .min(1)
    .max(MAXIMO_METODOS_PAGO)
    .refine((metodos) => metodos.some((metodo) => metodo.activo), {
      message: "Debe haber al menos un método de pago activo.",
    })
    .refine(idsSinRepetir, { message: "Hay métodos repetidos." })
    .refine((metodos) => textosSinRepetir(metodos.map(({ nombre }) => nombre)), {
      message: "Hay métodos de pago con el mismo nombre.",
    }),
});

export const esquemaConfiguracionDto = z.object({
  pedidos: esquemaHorarioPedidosDto,
  franjas: z.array(esquemaFranjaDto).max(MAXIMO_FRANJAS),
  zonas: z.array(esquemaZonaDto).max(MAXIMO_ZONAS),
  puntosRecojo: z.array(esquemaPuntoRecojoDto).max(MAXIMO_PUNTOS_RECOJO),
  metodosPago: z.array(esquemaMetodoPagoDto).max(MAXIMO_METODOS_PAGO),
});

export type HorarioPedidosDto = z.infer<typeof esquemaHorarioPedidosDto>;
export type FranjaDto = z.infer<typeof esquemaFranjaDto>;
export type ZonaDto = z.infer<typeof esquemaZonaDto>;
export type PuntoRecojoDto = z.infer<typeof esquemaPuntoRecojoDto>;
export type MetodoPagoDto = z.infer<typeof esquemaMetodoPagoDto>;
export type GuardarFranjasDto = z.infer<typeof esquemaGuardarFranjasDto>;
export type GuardarZonasDto = z.infer<typeof esquemaGuardarZonasDto>;
export type GuardarPuntosRecojoDto = z.infer<typeof esquemaGuardarPuntosRecojoDto>;
export type GuardarMetodosPagoDto = z.infer<typeof esquemaGuardarMetodosPagoDto>;
export type ConfiguracionDto = z.infer<typeof esquemaConfiguracionDto>;
