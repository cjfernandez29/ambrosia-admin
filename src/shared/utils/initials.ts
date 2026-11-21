export function calcularIniciales(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return "?";
  return palabras
    .slice(0, 2)
    .map((palabra) => (Array.from(palabra)[0] ?? "").toLocaleUpperCase("es"))
    .join("");
}
