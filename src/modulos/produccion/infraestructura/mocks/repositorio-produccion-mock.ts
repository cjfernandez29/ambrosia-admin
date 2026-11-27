import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import { TAMANO_PAGINA_PRODUCCION } from "../../dominio/produccion";
import type { RepositorioProduccion } from "../../dominio/repositorio-produccion";
import { aProduccionDelDia } from "../mappers/mapeador-produccion";

export function crearRepositorioProduccionMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioProduccion {
  return {
    async obtener(filtro) {
      await esperar(retrasoMs);
      // TODO: GET /admin/produccion?dia=&tipo=&pagina=&tamano= (specs-backend/admin/BACKEND.md §11).
      return conErroresDeDominio(() =>
        aProduccionDelDia(
          servidorMock.produccion.obtener({
            tipo: filtro.tipo ?? undefined,
            pagina: filtro.pagina,
            tamano: TAMANO_PAGINA_PRODUCCION,
          }),
        ),
      );
    },
  };
}
