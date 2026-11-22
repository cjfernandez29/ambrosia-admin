import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import type { ReiniciadorDatos } from "../../dominio/reiniciador-datos";

export function crearReiniciadorDatosMock(retrasoMs: number = env.retrasoMockMs): ReiniciadorDatos {
  return {
    async reiniciar() {
      await esperar(retrasoMs);
      conErroresDeDominio(() => servidorMock.demo.reiniciarDatos());
    },
  };
}
