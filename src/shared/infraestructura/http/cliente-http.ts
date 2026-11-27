import { z } from "zod";

export const TIEMPO_LIMITE_POR_DEFECTO_MS = 10_000;
export const REINTENTOS_GET_POR_DEFECTO = 1;

export type MetodoHttp = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface PeticionHttp {
  ruta: string;
  metodo?: MetodoHttp;
  cuerpo?: unknown;
  signal?: AbortSignal;
}

export interface OpcionesClienteHttp {
  urlBase: string;
  tiempoLimiteMs?: number;
  reintentosGet?: number;
  fetch?: typeof fetch;
}

export interface ClienteHttp {
  solicitar(peticion: PeticionHttp): Promise<unknown>;
}

const esquemaErrorRespuesta = z.object({
  estado: z.number().int().optional(),
  codigo: z.string().min(1).max(64),
  mensaje: z.string().max(500),
  campos: z.record(z.string(), z.string()).optional(),
});

export class ErrorRespuestaHttp extends Error {
  readonly estado: number;
  readonly codigo: string;
  readonly campos?: Readonly<Record<string, string>>;

  constructor(estado: number, codigo: string, mensaje: string, campos?: Record<string, string>) {
    super(mensaje);
    this.name = "ErrorRespuestaHttp";
    this.estado = estado;
    this.codigo = codigo;
    if (campos) this.campos = Object.freeze({ ...campos });
  }
}

function nombreDe(error: unknown): string | null {
  return error instanceof Error || error instanceof DOMException ? error.name : null;
}

function esTiempoAgotado(error: unknown): boolean {
  return nombreDe(error) === "TimeoutError";
}

async function leerCuerpo(respuesta: Response): Promise<unknown> {
  if (respuesta.status === 204) return null;
  const texto = await respuesta.text();
  if (!texto) return null;
  try {
    return JSON.parse(texto) as unknown;
  } catch {
    return texto;
  }
}

function errorDeRespuesta(estado: number, cuerpo: unknown): ErrorRespuestaHttp {
  const forma = esquemaErrorRespuesta.safeParse(cuerpo);
  if (forma.success) {
    return new ErrorRespuestaHttp(estado, forma.data.codigo, forma.data.mensaje, forma.data.campos);
  }
  return new ErrorRespuestaHttp(estado, "INTERNO", "El servidor respondió con un error.");
}

export function crearClienteHttp({
  urlBase,
  tiempoLimiteMs = TIEMPO_LIMITE_POR_DEFECTO_MS,
  reintentosGet = REINTENTOS_GET_POR_DEFECTO,
  fetch: hacerFetch = globalThis.fetch,
}: OpcionesClienteHttp): ClienteHttp {
  async function intentar({ ruta, metodo = "GET", cuerpo, signal }: PeticionHttp) {
    const senales = [AbortSignal.timeout(tiempoLimiteMs), ...(signal ? [signal] : [])];
    const respuesta = await hacerFetch(new URL(ruta, urlBase), {
      method: metodo,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(cuerpo === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      signal: AbortSignal.any(senales),
    });
    const datos = await leerCuerpo(respuesta);
    if (!respuesta.ok) throw errorDeRespuesta(respuesta.status, datos);
    return datos;
  }

  return {
    async solicitar(peticion) {
      const metodo = peticion.metodo ?? "GET";
      const intentosMaximos = metodo === "GET" ? reintentosGet + 1 : 1;
      let ultimoError: unknown = null;
      for (let intento = 1; intento <= intentosMaximos; intento += 1) {
        try {
          return await intentar(peticion);
        } catch (error) {
          if (peticion.signal?.aborted) throw error;
          ultimoError = esTiempoAgotado(error)
            ? new ErrorRespuestaHttp(504, "TIEMPO_AGOTADO", "El servidor tardó demasiado.")
            : error instanceof ErrorRespuestaHttp
              ? error
              : new ErrorRespuestaHttp(503, "SIN_CONEXION", "No se pudo conectar con el servidor.");
          const reintentable =
            !(ultimoError instanceof ErrorRespuestaHttp) || ultimoError.estado >= 500;
          if (!reintentable) break;
        }
      }
      throw ultimoError;
    },
  };
}
