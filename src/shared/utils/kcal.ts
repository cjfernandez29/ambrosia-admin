export function formatearKcal(kcal: number): string {
  if (!Number.isFinite(kcal)) {
    throw new Error(`Kcal inválidas: ${kcal}`);
  }
  const redondeado = Math.round(kcal);
  const signo = redondeado < 0 ? "-" : "";
  const digitos = String(Math.abs(redondeado));
  return signo + digitos.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
