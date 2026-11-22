import type { z } from "zod";
import { crearErrorApi } from "@/api";

const PREFIJO_VALIDO = /^[a-z][a-z0-9-]{0,40}$/;
const CAMPO_RAIZ = "_raiz";

let fechaFija: Date | null = null;

export function clonar<T>(valor: T): T {
  return structuredClone(valor);
}

export function generarId(prefijo: string): string {
  if (!PREFIJO_VALIDO.test(prefijo)) throw new Error(`Prefijo de id inválido: ${prefijo}`);
  return `${prefijo}-${crypto.randomUUID().slice(0, 8)}`;
}

export function validarEntrada<T>(esquema: z.ZodType<T>, datos: unknown): T {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return resultado.data;
  const campos: Record<string, string> = {};
  for (const problema of resultado.error.issues) {
    const campo = problema.path.length > 0 ? problema.path.join(".") : CAMPO_RAIZ;
    campos[campo] ??= problema.message;
  }
  throw crearErrorApi("VALIDACION", "Los datos enviados no son válidos.", campos);
}

export function ahora(): Date {
  return fechaFija ? new Date(fechaFija) : new Date();
}

export function fijarAhora(fecha: Date | null): void {
  fechaFija = fecha ? new Date(fecha) : null;
}

export function normalizarTexto(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

export function paginar<T>(
  items: readonly T[],
  pagina: number,
  tamano: number,
): { items: T[]; total: number; pagina: number; tamano: number } {
  const inicio = (pagina - 1) * tamano;
  return { items: items.slice(inicio, inicio + tamano), total: items.length, pagina, tamano };
}
