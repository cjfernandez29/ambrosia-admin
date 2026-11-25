import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaCambioContrasena } from "../dominio/cambio-contrasena";
import type { RepositorioCuenta } from "../dominio/repositorio-cuenta";

export async function cambiarContrasena(
  repositorio: RepositorioCuenta,
  entrada: unknown,
): Promise<void> {
  return repositorio.cambiarContrasena(validarEntradaDeUsuario(esquemaCambioContrasena, entrada));
}
