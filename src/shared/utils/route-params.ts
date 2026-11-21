const PATRON_ID_RUTA = /^[a-z0-9-]{1,64}$/;

export function esIdDeRuta(valor: unknown): valor is string {
  return typeof valor === "string" && PATRON_ID_RUTA.test(valor);
}
