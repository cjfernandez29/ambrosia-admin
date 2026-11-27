import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import type { RepositorioCocina } from "../../dominio/repositorio-cocina";
import { aEtiqueta, aPedidoCocina, aPedidosCocina } from "../mappers/mapeador-cocina";

export function crearRepositorioCocinaMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioCocina {
  return {
    async pedidos() {
      await esperar(retrasoMs);
      // TODO: GET /admin/cocina/pedidos?franja= (specs-backend/admin/BACKEND.md §10).
      return conErroresDeDominio(() => aPedidosCocina(servidorMock.cocina.pedidos({})));
    },
    async empezar(id) {
      await esperar(retrasoMs);
      // TODO: POST /admin/cocina/pedidos/{id}/empezar (specs-backend/admin/BACKEND.md §10).
      return conErroresDeDominio(() => aPedidoCocina(servidorMock.cocina.empezar(id)));
    },
    async marcarListo(id) {
      await esperar(retrasoMs);
      // TODO: POST /admin/cocina/pedidos/{id}/listo (specs-backend/admin/BACKEND.md §10).
      return conErroresDeDominio(() => aPedidoCocina(servidorMock.cocina.listo(id)));
    },
    async etiqueta(id) {
      await esperar(retrasoMs);
      // TODO: GET /admin/cocina/pedidos/{id}/etiqueta (specs-backend/admin/BACKEND.md §10).
      return conErroresDeDominio(() => aEtiqueta(servidorMock.cocina.etiqueta(id)));
    },
  };
}
