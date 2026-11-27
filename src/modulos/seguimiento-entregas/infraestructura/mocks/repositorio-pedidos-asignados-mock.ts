import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import { TAMANO_PAGINA_ASIGNADOS } from "../../dominio/pedido-asignado";
import type { RepositorioPedidosAsignados } from "../../dominio/repositorio-pedidos-asignados";
import { aPedidosAsignados } from "../mappers/mapeador-pedidos-asignados";

export function crearRepositorioPedidosAsignadosMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioPedidosAsignados {
  return {
    async listar(filtro, pagina) {
      await esperar(retrasoMs);
      // TODO: GET /admin/entregas/asignados?dia=&repartidorId=&pagina=&tamano= (specs-backend/admin/BACKEND.md §15).
      return conErroresDeDominio(() =>
        aPedidosAsignados(
          servidorMock.entregas.asignados({
            ...(filtro.repartidorId ? { repartidorId: filtro.repartidorId } : {}),
            pagina,
            tamano: TAMANO_PAGINA_ASIGNADOS,
          }),
        ),
      );
    },
  };
}
