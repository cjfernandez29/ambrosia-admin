import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import type { RepositorioPedidosAsignados } from "../../dominio/repositorio-pedidos-asignados";
import { aPedidosAsignados } from "../mappers/mapeador-pedidos-asignados";

export function crearRepositorioPedidosAsignadosMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioPedidosAsignados {
  return {
    async listar(filtro) {
      await esperar(retrasoMs);
      // TODO: GET /admin/entregas/asignados?dia=&repartidorId= (BACKEND.md §15).
      return conErroresDeDominio(() =>
        aPedidosAsignados(
          servidorMock.entregas.asignados(
            filtro.repartidorId ? { repartidorId: filtro.repartidorId } : {},
          ),
        ),
      );
    },
  };
}
