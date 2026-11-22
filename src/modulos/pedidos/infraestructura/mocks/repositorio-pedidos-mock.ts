import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import { TAMANO_PAGINA_PEDIDOS } from "../../dominio/pedido";
import type { RepositorioPedidos } from "../../dominio/repositorio-pedidos";
import { aContadoresPorEtapa, aPaginaPedidos, aPedidoAdmin } from "../mappers/mapeador-pedido";

export function crearRepositorioPedidosMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioPedidos {
  return {
    async listar(filtro) {
      await esperar(retrasoMs);
      // TODO: GET /admin/pedidos?dia=&estado=&q=&pagina=&tamano= (BACKEND.md §8).
      return conErroresDeDominio(() =>
        aPaginaPedidos(
          servidorMock.pedidos.listar({
            estado: filtro.estado === "todos" ? undefined : filtro.estado,
            q: filtro.q || undefined,
            pagina: filtro.pagina,
            tamano: TAMANO_PAGINA_PEDIDOS,
          }),
        ),
      );
    },
    async obtener(id) {
      await esperar(retrasoMs);
      // TODO: GET /admin/pedidos/{id} (BACKEND.md §8).
      return conErroresDeDominio(() => aPedidoAdmin(servidorMock.pedidos.obtener(id)));
    },
    async cambiarEstado(id, estado) {
      await esperar(retrasoMs);
      // TODO: PATCH /admin/pedidos/{id}/estado { estado } (BACKEND.md §8).
      return conErroresDeDominio(() =>
        aPedidoAdmin(servidorMock.pedidos.cambiarEstado(id, { estado })),
      );
    },
    async contadoresPorEtapa() {
      await esperar(retrasoMs);
      // TODO: GET /admin/pedidos/contadores-por-estado?dia= (BACKEND.md §8).
      return conErroresDeDominio(() =>
        aContadoresPorEtapa(servidorMock.pedidos.contadoresPorEstado({})),
      );
    },
  };
}
