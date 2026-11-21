import type { IntentoIngresoDb } from "../db";

export const MAXIMO_FALLOS_INGRESO = 5;
export const DURACION_BLOQUEO_MS = 15 * 60 * 1000;

const SIN_FALLOS: IntentoIngresoDb = { fallos: 0, bloqueadoHasta: null };

export function bloqueoVigente(intento: IntentoIngresoDb | undefined, momento: Date): Date | null {
  if (!intento?.bloqueadoHasta) return null;
  const hasta = new Date(intento.bloqueadoHasta);
  return hasta.getTime() > momento.getTime() ? hasta : null;
}

export function registrarFallo(
  intento: IntentoIngresoDb | undefined,
  momento: Date,
): IntentoIngresoDb {
  const base = intento && !intento.bloqueadoHasta ? intento : SIN_FALLOS;
  const fallos = base.fallos + 1;
  if (fallos < MAXIMO_FALLOS_INGRESO) return { fallos, bloqueadoHasta: null };
  return {
    fallos,
    bloqueadoHasta: new Date(momento.getTime() + DURACION_BLOQUEO_MS).toISOString(),
  };
}
