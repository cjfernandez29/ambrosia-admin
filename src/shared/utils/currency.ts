export const PRECIO_NO_DISPONIBLE = "S/ —";

export function formatearPrecio(centimos: number): string {
  if (!Number.isInteger(centimos) || centimos < 0) {
    throw new Error(`Precio inválido: ${centimos}. Debe ser un entero de céntimos ≥ 0.`);
  }
  const soles = Math.floor(centimos / 100);
  const resto = String(centimos % 100).padStart(2, "0");
  return `S/ ${soles}.${resto}`;
}

const PATRON_SOLES = /^\d{1,6}([.,]\d{1,2})?$/;

export function solesACentimos(texto: string): number | null {
  const limpio = texto.trim();
  if (!PATRON_SOLES.test(limpio)) return null;
  return Math.round(Number(limpio.replace(",", ".")) * 100);
}

export function centimosASoles(centimos: number): string {
  return (centimos / 100).toFixed(2);
}
