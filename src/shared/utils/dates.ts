import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export const ZONA_HORARIA = "America/Lima";

function enLima(fecha: Date): TZDate {
  return new TZDate(fecha, ZONA_HORARIA);
}

export function claveDiaLima(fecha: Date): string {
  return format(enLima(fecha), "yyyy-MM-dd");
}

export function formatearFechaLarga(fecha: Date): string {
  const texto = format(enLima(fecha), "EEEE d 'de' MMMM", { locale: es });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function formatearHora12(hora: string): string {
  const coincidencia = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hora);
  if (!coincidencia) throw new Error(`Hora inválida: ${hora}. Usa "HH:mm".`);
  const horas = Number(coincidencia[1]);
  const sufijo = horas < 12 ? "a. m." : "p. m.";
  const horas12 = horas % 12 === 0 ? 12 : horas % 12;
  return `${horas12}:${coincidencia[2]} ${sufijo}`;
}

export function formatearHoraLima(fecha: Date): string {
  return formatearHora12(format(enLima(fecha), "HH:mm"));
}

const PATRON_HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function esHoraValida(hora: string): boolean {
  return PATRON_HORA.test(hora);
}

export function minutosDelDia(hora: string): number {
  const coincidencia = PATRON_HORA.exec(hora);
  if (!coincidencia) throw new Error(`Hora inválida: ${hora}. Usa "HH:mm".`);
  return Number(coincidencia[1]) * 60 + Number(coincidencia[2]);
}

function horaCorta(hora: string): string {
  const coincidencia = PATRON_HORA.exec(hora);
  if (!coincidencia) throw new Error(`Hora inválida: ${hora}. Usa "HH:mm".`);
  const horas = Number(coincidencia[1]) % 12 || 12;
  return `${horas}:${coincidencia[2]}`;
}

export function formatearRangoHoras(inicio: string, fin: string): string {
  return `${horaCorta(inicio)} – ${horaCorta(fin)}`;
}

export function formatearFechaCorta(fecha: Date): string {
  return format(enLima(fecha), "d MMM yyyy", { locale: es }).replace(".", "");
}
