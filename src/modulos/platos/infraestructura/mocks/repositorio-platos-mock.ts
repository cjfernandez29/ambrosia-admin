import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import type { RepositorioPlatos } from "../../dominio/repositorio-platos";
import { aPaginaPlatos, aPlatoCatalogo, aSiguienteCodigo } from "../mappers/mapeador-plato";

export function crearRepositorioPlatosMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioPlatos {
  return {
    async listar(filtro) {
      await esperar(retrasoMs);
      // TODO: GET /admin/platos?pagina=&tamano=&categoria=&q= (specs-backend/admin/BACKEND.md §5).
      return conErroresDeDominio(() => aPaginaPlatos(servidorMock.platos.listar(filtro)));
    },
    async obtener(id) {
      await esperar(retrasoMs);
      // TODO: GET /admin/platos/{id} (specs-backend/admin/BACKEND.md §5).
      return conErroresDeDominio(() => aPlatoCatalogo(servidorMock.platos.obtener(id)));
    },
    async siguienteCodigo() {
      await esperar(retrasoMs);
      // TODO: GET /admin/platos/siguiente-codigo (specs-backend/admin/BACKEND.md §5).
      return conErroresDeDominio(() => aSiguienteCodigo(servidorMock.platos.siguienteCodigo()));
    },
    async crear(datos) {
      await esperar(retrasoMs);
      // TODO: POST /admin/platos (specs-backend/admin/BACKEND.md §5).
      return conErroresDeDominio(() => aPlatoCatalogo(servidorMock.platos.crear(datos)));
    },
    async editar(id, datos) {
      await esperar(retrasoMs);
      // TODO: PUT /admin/platos/{id} (specs-backend/admin/BACKEND.md §5).
      return conErroresDeDominio(() => aPlatoCatalogo(servidorMock.platos.editar(id, datos)));
    },
    async eliminar(id) {
      await esperar(retrasoMs);
      // TODO: DELETE /admin/platos/{id} (specs-backend/admin/BACKEND.md §5).
      conErroresDeDominio(() => servidorMock.platos.eliminar(id));
    },
  };
}
