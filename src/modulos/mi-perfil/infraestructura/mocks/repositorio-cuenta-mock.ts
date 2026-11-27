import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import type { RepositorioCuenta } from "../../dominio/repositorio-cuenta";

export function crearRepositorioCuentaMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioCuenta {
  return {
    async cambiarContrasena(cambio) {
      await esperar(retrasoMs);
      // TODO: PUT /admin/me/contrasena { contrasenaActual, contrasenaNueva } (specs-backend/admin/BACKEND.md §14).
      return conErroresDeDominio(() => servidorMock.cuenta.cambiarContrasena(cambio));
    },
  };
}
