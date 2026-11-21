import type { CredencialesIngreso } from "./credenciales-ingreso";
import type { Sesion } from "./sesion";

export interface ProveedorSesion {
  iniciarSesion(credenciales: CredencialesIngreso): Promise<Sesion>;
  obtenerSesion(): Promise<Sesion | null>;
  cerrarSesion(): Promise<void>;
}
