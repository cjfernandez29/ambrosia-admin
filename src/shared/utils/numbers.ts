export function formatearDecimal(valor: number, decimales = 1): string {
  if (!Number.isFinite(valor)) throw new Error(`Número inválido: ${valor}`);
  if (!Number.isInteger(decimales) || decimales < 0) {
    throw new Error(`Decimales inválidos: ${decimales}`);
  }
  const factor = 10 ** decimales;
  return String(Math.round(valor * factor) / factor);
}
