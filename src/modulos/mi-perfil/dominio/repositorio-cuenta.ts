import type { CambioContrasena } from "./cambio-contrasena";

export interface RepositorioCuenta {
  cambiarContrasena(cambio: CambioContrasena): Promise<void>;
}
