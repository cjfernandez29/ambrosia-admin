import { TAMANO_PAGINA_FICHA } from "@/api";
import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import { TAMANO_PAGINA_CLIENTES } from "../../dominio/cliente";
import type { RepositorioClientes } from "../../dominio/repositorio-clientes";
import {
  aClienteFicha,
  aPaginaClientes,
  aPaginaComentarios,
  aPaginaHistorial,
} from "../mappers/mapeador-cliente";

export function crearRepositorioClientesMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioClientes {
  return {
    async listar(filtro) {
      await esperar(retrasoMs);
      // TODO: GET /admin/clientes?pagina=&tamano=&q= (specs-backend/admin/BACKEND.md §7).
      return conErroresDeDominio(() =>
        aPaginaClientes(
          servidorMock.clientes.listar({
            pagina: filtro.pagina,
            tamano: TAMANO_PAGINA_CLIENTES,
            q: filtro.q,
          }),
        ),
      );
    },
    async obtener(id) {
      await esperar(retrasoMs);
      // TODO: GET /admin/clientes/{id} (specs-backend/admin/BACKEND.md §7).
      return conErroresDeDominio(() => aClienteFicha(servidorMock.clientes.obtener(id)));
    },
    async historial(id, pagina) {
      await esperar(retrasoMs);
      // TODO: GET /admin/clientes/{id}/pedidos?pagina=&tamano= (specs-backend/admin/BACKEND.md §7).
      return conErroresDeDominio(() =>
        aPaginaHistorial(
          servidorMock.clientes.historial(id, { pagina, tamano: TAMANO_PAGINA_FICHA }),
        ),
      );
    },
    async comentarios(id, pagina) {
      await esperar(retrasoMs);
      // TODO: GET /admin/clientes/{id}/comentarios?pagina=&tamano= (specs-backend/admin/BACKEND.md §7).
      return conErroresDeDominio(() =>
        aPaginaComentarios(
          servidorMock.clientes.comentarios(id, { pagina, tamano: TAMANO_PAGINA_FICHA }),
        ),
      );
    },
  };
}
