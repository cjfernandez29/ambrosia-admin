import { TZDate } from "@date-fns/tz";
import { format, isSameDay } from "date-fns";
import { es } from "date-fns/locale";

export const ZONA_HORARIA = "America/Lima";

function enLima(fecha: Date): TZDate {
  return new TZDate(fecha, ZONA_HORARIA);
}

export function ahoraEnLima(): TZDate {
  return TZDate.tz(ZONA_HORARIA);
}

export function claveDiaLima(fecha: Date): string {
  return format(enLima(fecha), "yyyy-MM-dd");
}

export function esMismoDiaEnLima(a: Date, b: Date): boolean {
  return isSameDay(enLima(a), enLima(b));
}

export function formatearFechaLarga(fecha: Date): string {
  const texto = format(enLima(fecha), "EEEE d 'de' MMMM", { locale: es });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function horaClienteIso(fecha: Date = new Date()): string {
  return format(enLima(fecha), "yyyy-MM-dd'T'HH:mm:ssXXX");
}

export function estaAntesDeHoraLimite(fecha: Date, horaLimite: string): boolean {
  const coincidencia = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(horaLimite);
  if (!coincidencia) {
    throw new Error(`Hora límite inválida: ${horaLimite}. Usa "HH:mm".`);
  }
  const lima = enLima(fecha);
  const minutosActuales = lima.getHours() * 60 + lima.getMinutes();
  const minutosLimite = Number(coincidencia[1]) * 60 + Number(coincidencia[2]);
  return minutosActuales < minutosLimite;
}

export function formatearHora12(hora: string): string {
  const coincidencia = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hora);
  if (!coincidencia) throw new Error(`Hora inválida: ${hora}. Usa "HH:mm".`);
  const horas = Number(coincidencia[1]);
  const sufijo = horas < 12 ? "a. m." : "p. m.";
  const horas12 = horas % 12 === 0 ? 12 : horas % 12;
  return `${horas12}:${coincidencia[2]} ${sufijo}`;
}

const PATRON_MES = /^(\d{4})-(0[1-9]|1[0-2])$/;
const PATRON_DIA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function mediodiaEnLima(dia: string): TZDate {
  if (!PATRON_DIA.test(dia)) throw new Error(`Día inválido: ${dia}. Usa "yyyy-MM-dd".`);
  return enLima(new Date(`${dia}T12:00:00-05:00`));
}

export function claveMesLima(fecha: Date): string {
  return format(enLima(fecha), "yyyy-MM");
}

export function desplazarMes(mes: string, meses: number): string {
  const coincidencia = PATRON_MES.exec(mes);
  if (!coincidencia) throw new Error(`Mes inválido: ${mes}. Usa "yyyy-MM".`);
  const total = Number(coincidencia[1]) * 12 + Number(coincidencia[2]) - 1 + meses;
  const anio = Math.floor(total / 12);
  const numero = (total % 12) + 1;
  return `${String(anio).padStart(4, "0")}-${String(numero).padStart(2, "0")}`;
}

export function formatearMesAnio(mes: string): string {
  if (!PATRON_MES.test(mes)) throw new Error(`Mes inválido: ${mes}. Usa "yyyy-MM".`);
  const texto = format(mediodiaEnLima(`${mes}-15`), "MMMM yyyy", { locale: es });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function diaSemanaCorto(dia: string): string {
  return format(mediodiaEnLima(dia), "EEE", { locale: es }).replace(".", "");
}

export function numeroDelDia(dia: string): number {
  return mediodiaEnLima(dia).getDate();
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function formatearDiaConAnio(dia: string): string {
  return capitalizar(format(mediodiaEnLima(dia), "EEEE d 'de' MMMM 'de' yyyy", { locale: es }));
}

export function formatearHoraLima(fecha: Date): string {
  return formatearHora12(format(enLima(fecha), "HH:mm"));
}

export function formatearFechaHora(fecha: Date): string {
  const lima = enLima(fecha);
  const dia = format(lima, "EEEE d 'de' MMMM 'de' yyyy", { locale: es });
  return `${capitalizar(dia)}, ${formatearHora12(format(lima, "HH:mm"))}`;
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
