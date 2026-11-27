import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import type { RepositorioCategoriasPlato } from "../../dominio/repositorio-categorias-plato";
import { aCategoriaPlato, aCategoriasPlato } from "../mappers/mapeador-plato";

export function crearRepositorioCategoriasPlatoMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioCategoriasPlato {
  return {
    async listar() {
      await esperar(retrasoMs);
      // TODO: GET /admin/categorias-plato (specs-backend/admin/BACKEND.md §5).
      return conErroresDeDominio(() => aCategoriasPlato(servidorMock.categoriasPlato.listar()));
    },
    async crear(datos) {
      await esperar(retrasoMs);
      // TODO: POST /admin/categorias-plato (specs-backend/admin/BACKEND.md §5).
      return conErroresDeDominio(() => aCategoriaPlato(servidorMock.categoriasPlato.crear(datos)));
    },
    async editar(id, datos) {
      await esperar(retrasoMs);
      // TODO: PUT /admin/categorias-plato/{id} (specs-backend/admin/BACKEND.md §5).
      return conErroresDeDominio(() =>
        aCategoriaPlato(servidorMock.categoriasPlato.editar(id, datos)),
      );
    },
    async eliminar(id) {
      await esperar(retrasoMs);
      // TODO: DELETE /admin/categorias-plato/{id} (specs-backend/admin/BACKEND.md §5).
      conErroresDeDominio(() => servidorMock.categoriasPlato.eliminar(id));
    },
  };
}
