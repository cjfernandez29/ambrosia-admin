export const PRECIO_NO_DISPONIBLE = "S/ —";

export function formatearPrecio(centimos: number): string {
  if (!Number.isInteger(centimos) || centimos < 0) {
    throw new Error(`Precio inválido: ${centimos}. Debe ser un entero de céntimos ≥ 0.`);
  }
  const soles = Math.floor(centimos / 100);
  const resto = String(centimos % 100).padStart(2, "0");
  return `S/ ${soles}.${resto}`;
}
