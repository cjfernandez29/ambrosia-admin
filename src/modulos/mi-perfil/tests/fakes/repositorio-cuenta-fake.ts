import type { CambioContrasena } from "../../dominio/cambio-contrasena";
import type { RepositorioCuenta } from "../../dominio/repositorio-cuenta";

export interface RepositorioCuentaFake extends RepositorioCuenta {
  cambios: CambioContrasena[];
}

export function crearRepositorioCuentaFake(): RepositorioCuentaFake {
  const fake: RepositorioCuentaFake = {
    cambios: [],
    async cambiarContrasena(cambio) {
      fake.cambios.push(cambio);
    },
  };
  return fake;
}
