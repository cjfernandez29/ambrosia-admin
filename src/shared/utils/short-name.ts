export function nombreCorto(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/).filter(Boolean);
  if (palabras.length <= 2) return palabras.join(" ");
  const apellido = palabras.length === 3 ? palabras[1] : palabras[2];
  return `${palabras[0]} ${apellido}`;
}
