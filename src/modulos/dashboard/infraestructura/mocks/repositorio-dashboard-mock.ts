import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import type { RepositorioDashboard } from "../../dominio/repositorio-dashboard";
import { aContadores, aResumenDia } from "../mappers/mapeador-dashboard";

export function crearRepositorioDashboardMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioDashboard {
  return {
    async resumen() {
      await esperar(retrasoMs);
      // TODO: GET /admin/dashboard?dia= (specs-backend/admin/BACKEND.md §13).
      return conErroresDeDominio(() => aResumenDia(servidorMock.dashboard.resumen({})));
    },
    async contadores() {
      await esperar(retrasoMs);
      // TODO: GET /admin/contadores (specs-backend/admin/BACKEND.md §13).
      return conErroresDeDominio(() => aContadores(servidorMock.dashboard.contadores()));
    },
  };
}
