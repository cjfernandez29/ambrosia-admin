import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import type { RepositorioUsuarios } from "../../dominio/repositorio-usuarios";
import { TAMANO_PAGINA_USUARIOS } from "../../dominio/usuario-equipo";
import { aPaginaUsuarios, aUsuarioEquipo } from "../mappers/mapeador-usuario";

export function crearRepositorioUsuariosMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioUsuarios {
  return {
    async listar(filtro) {
      await esperar(retrasoMs);
      // TODO: GET /admin/usuarios?pagina=&tamano=&q= (specs-backend/admin/BACKEND.md §2).
      return conErroresDeDominio(() =>
        aPaginaUsuarios(
          servidorMock.usuarios.listar({
            pagina: filtro.pagina,
            tamano: TAMANO_PAGINA_USUARIOS,
            q: filtro.q,
          }),
        ),
      );
    },
    async crear(datos) {
      await esperar(retrasoMs);
      // TODO: POST /admin/usuarios (specs-backend/admin/BACKEND.md §2).
      return conErroresDeDominio(() => aUsuarioEquipo(servidorMock.usuarios.crear(datos)));
    },
    async editar(id, cambios) {
      await esperar(retrasoMs);
      // TODO: PUT /admin/usuarios/{id} (specs-backend/admin/BACKEND.md §2).
      return conErroresDeDominio(() => aUsuarioEquipo(servidorMock.usuarios.editar(id, cambios)));
    },
    async cambiarEstado(id, activo) {
      await esperar(retrasoMs);
      // TODO: PATCH /admin/usuarios/{id}/estado { activo } (specs-backend/admin/BACKEND.md §2).
      return conErroresDeDominio(() =>
        aUsuarioEquipo(servidorMock.usuarios.cambiarEstado(id, { activo })),
      );
    },
  };
}
