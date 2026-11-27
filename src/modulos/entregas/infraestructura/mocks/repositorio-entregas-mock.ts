import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import type { RepositorioEntregas } from "../../dominio/repositorio-entregas";
import { aEntregaResuelta, aPedidosListos, aRepartidores } from "../mappers/mapeador-entregas";

export function crearRepositorioEntregasMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioEntregas {
  return {
    async pedidosListos() {
      await esperar(retrasoMs);
      // TODO: GET /admin/entregas/listos (specs-backend/admin/BACKEND.md §12).
      return conErroresDeDominio(() => aPedidosListos(servidorMock.entregas.listos()));
    },
    async repartidoresActivos() {
      await esperar(retrasoMs);
      // TODO: GET /admin/repartidores?activos=true (specs-backend/admin/BACKEND.md §12).
      return conErroresDeDominio(() =>
        aRepartidores(servidorMock.entregas.repartidores({ activos: "true" })),
      );
    },
    async entregaDirecta(pedidoId) {
      await esperar(retrasoMs);
      // TODO: POST /admin/entregas/{id}/entrega-directa (specs-backend/admin/BACKEND.md §12).
      return conErroresDeDominio(() =>
        aEntregaResuelta(servidorMock.entregas.entregaDirecta(pedidoId)),
      );
    },
    async asignar(pedidoId, repartidorId) {
      await esperar(retrasoMs);
      // TODO: POST /admin/entregas/{id}/asignar { repartidorId } (specs-backend/admin/BACKEND.md §12).
      return conErroresDeDominio(() =>
        aEntregaResuelta(servidorMock.entregas.asignar(pedidoId, { repartidorId })),
      );
    },
  };
}
