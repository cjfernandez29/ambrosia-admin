import type { ProveedorSesion } from "../dominio/proveedor-sesion";

export function cerrarSesion(proveedor: ProveedorSesion): Promise<void> {
  return proveedor.cerrarSesion();
}
