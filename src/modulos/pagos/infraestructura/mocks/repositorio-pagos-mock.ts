import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import { TAMANO_PAGINA_CONFIRMADOS } from "../../dominio/pago";
import type { RepositorioPagos } from "../../dominio/repositorio-pagos";
import { aPagoResuelto, aPaginaConfirmados, aPagosPendientes } from "../mappers/mapeador-pago";

export function crearRepositorioPagosMock(retrasoMs: number = env.retrasoMockMs): RepositorioPagos {
  return {
    async pendientes() {
      await esperar(retrasoMs);
      // TODO: GET /admin/pagos/pendientes (BACKEND.md §9).
      return conErroresDeDominio(() => aPagosPendientes(servidorMock.pagos.pendientes()));
    },
    async confirmar(pedidoId) {
      await esperar(retrasoMs);
      // TODO: POST /admin/pagos/{pedidoId}/confirmar (BACKEND.md §9).
      return conErroresDeDominio(() => aPagoResuelto(servidorMock.pagos.confirmar(pedidoId)));
    },
    async rechazar(pedidoId, motivo) {
      await esperar(retrasoMs);
      // TODO: POST /admin/pagos/{pedidoId}/rechazar { motivo? } (BACKEND.md §9).
      return conErroresDeDominio(() =>
        aPagoResuelto(servidorMock.pagos.rechazar(pedidoId, { motivo })),
      );
    },
    async confirmados(filtro) {
      await esperar(retrasoMs);
      // TODO: GET /admin/pagos/confirmados?dia=&pagina=&tamano= (BACKEND.md §9).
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
