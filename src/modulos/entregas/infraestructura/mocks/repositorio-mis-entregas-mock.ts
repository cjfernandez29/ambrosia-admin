import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import { TAMANO_PAGINA_MIS_ENTREGAS } from "../../dominio/entrega";
import type { RepositorioMisEntregas } from "../../dominio/repositorio-mis-entregas";
import { aEntregaResuelta, aMisEntregas } from "../mappers/mapeador-entregas";

export function crearRepositorioMisEntregasMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioMisEntregas {
  return {
    async obtener(pagina) {
      await esperar(retrasoMs);
      // TODO: GET /admin/mis-entregas?dia=&pagina=&tamano= (specs-backend/admin/BACKEND.md §12).
      return conErroresDeDominio(() =>
        aMisEntregas(
          servidorMock.entregas.misEntregas({ pagina, tamano: TAMANO_PAGINA_MIS_ENTREGAS }),
        ),
      );
    },
    async marcarEntregado(pedidoId) {
      await esperar(retrasoMs);
      // TODO: POST /admin/mis-entregas/{id}/entregado (specs-backend/admin/BACKEND.md §12).
      return conErroresDeDominio(() =>
        aEntregaResuelta(servidorMock.entregas.marcarEntregado(pedidoId)),
      );
    },
  };
}
