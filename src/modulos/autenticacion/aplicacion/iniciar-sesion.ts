import { esquemaCredencialesIngreso } from "../dominio/credenciales-ingreso";
import { ErrorIngreso } from "../dominio/error-ingreso";
import type { ProveedorSesion } from "../dominio/proveedor-sesion";
import type { Sesion } from "../dominio/sesion";

export async function iniciarSesion(proveedor: ProveedorSesion, entrada: unknown): Promise<Sesion> {
  const credenciales = esquemaCredencialesIngreso.safeParse(entrada);
  if (!credenciales.success) throw new ErrorIngreso("credenciales");
  return proveedor.iniciarSesion(credenciales.data);
}
