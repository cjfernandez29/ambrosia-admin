import { z } from "zod";

export const ESTADOS_ERROR_API = {
  NO_AUTENTICADO: 401,
  CREDENCIALES_INVALIDAS: 401,
  SIN_PERMISO: 403,
  USUARIO_INACTIVO: 403,
  NO_ENCONTRADO: 404,
  CONFLICTO: 409,
  TRANSICION_INVALIDA: 409,
  VALIDACION: 422,
  REGLA_NEGOCIO: 422,
  DEMASIADOS_INTENTOS: 429,
  INTERNO: 500,
} as const;

export type CodigoErrorApi = keyof typeof ESTADOS_ERROR_API;

export const esquemaErrorApiDto = z.object({
  estado: z.number().int(),
  codigo: z.string(),
  mensaje: z.string(),
  campos: z.record(z.string(), z.string()).optional(),
});

export type ErrorApiDto = z.infer<typeof esquemaErrorApiDto>;

export class ErrorApi extends Error {
  readonly estado: number;
  readonly codigo: string;
  readonly campos?: Readonly<Record<string, string>>;

  constructor(dto: ErrorApiDto) {
    super(dto.mensaje);
    this.name = "ErrorApi";
    this.estado = dto.estado;
    this.codigo = dto.codigo;
    if (dto.campos) this.campos = Object.freeze({ ...dto.campos });
  }

  aDto(): ErrorApiDto {
    return {
      estado: this.estado,
      codigo: this.codigo,
      mensaje: this.message,
      ...(this.campos ? { campos: { ...this.campos } } : {}),
    };
  }
}

export function crearErrorApi(
  codigo: CodigoErrorApi,
  mensaje: string,
  campos?: Record<string, string>,
): ErrorApi {
  return new ErrorApi({ estado: ESTADOS_ERROR_API[codigo], codigo, mensaje, campos });
}

export function esErrorApi(valor: unknown): valor is ErrorApi {
  return valor instanceof ErrorApi;
}
