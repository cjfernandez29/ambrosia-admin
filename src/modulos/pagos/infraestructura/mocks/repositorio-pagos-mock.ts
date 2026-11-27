import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import { TAMANO_PAGINA_CONFIRMADOS, TAMANO_PAGINA_PENDIENTES } from "../../dominio/pago";
import type { RepositorioPagos } from "../../dominio/repositorio-pagos";
import {
  aCapturaPago,
  aPagoResuelto,
  aPaginaConfirmados,
  aPaginaPendientes,
} from "../mappers/mapeador-pago";

export function crearRepositorioPagosMock(retrasoMs: number = env.retrasoMockMs): RepositorioPagos {
  return {
    async pendientes(pagina) {
      await esperar(retrasoMs);
      // TODO: GET /admin/pagos/pendientes?pagina=&tamano= (specs-backend/admin/BACKEND.md §9).
      return conErroresDeDominio(() =>
        aPaginaPendientes(
          servidorMock.pagos.pendientes({ pagina, tamano: TAMANO_PAGINA_PENDIENTES }),
        ),
      );
    },
    async captura(pedidoId) {
      await esperar(retrasoMs);
      // TODO: GET /admin/pagos/{pedidoId}/captura (specs-backend/admin/BACKEND.md §9).
      return conErroresDeDominio(() => aCapturaPago(servidorMock.pagos.captura(pedidoId)));
    },
    async confirmar(pedidoId) {
      await esperar(retrasoMs);
      // TODO: POST /admin/pagos/{pedidoId}/confirmar (specs-backend/admin/BACKEND.md §9).
      return conErroresDeDominio(() => aPagoResuelto(servidorMock.pagos.confirmar(pedidoId)));
    },
    async rechazar(pedidoId, motivo) {
      await esperar(retrasoMs);
      // TODO: POST /admin/pagos/{pedidoId}/rechazar { motivo? } (specs-backend/admin/BACKEND.md §9).
      return conErroresDeDominio(() =>
        aPagoResuelto(servidorMock.pagos.rechazar(pedidoId, { motivo })),
      );
    },
    async confirmados(filtro) {
      await esperar(retrasoMs);
      // TODO: GET /admin/pagos/confirmados?dia=&pagina=&tamano= (specs-backend/admin/BACKEND.md §9).
      return conErroresDeDominio(() =>
        aPaginaConfirmados(
          servidorMock.pagos.confirmados({
            dia: filtro.dia,
            pagina: filtro.pagina,
            tamano: TAMANO_PAGINA_CONFIRMADOS,
          }),
        ),
      );
    },
  };
}
