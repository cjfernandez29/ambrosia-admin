import type { ProveedorSesion } from "../dominio/proveedor-sesion";
import { estaVigente, type Sesion } from "../dominio/sesion";

export async function obtenerSesionActual(
  proveedor: ProveedorSesion,
  ahora: Date = new Date(),
): Promise<Sesion | null> {
  const sesion = await proveedor.obtenerSesion();
  return sesion && estaVigente(sesion, ahora) ? sesion : null;
}
