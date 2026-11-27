import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import type { RepositorioMenuDelDia } from "../../dominio/repositorio-menu-del-dia";
import { aMenuDelDia } from "../mappers/mapeador-menu-del-dia";

export function crearRepositorioMenuDelDiaMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioMenuDelDia {
  return {
    async obtener() {
      await esperar(retrasoMs);
      // TODO: GET /admin/menu-del-dia?dia= (specs-backend/admin/BACKEND.md §6).
      return conErroresDeDominio(() => aMenuDelDia(servidorMock.menuDelDia.obtener({})));
    },
    async agregarPlato(seccion, platoId) {
      await esperar(retrasoMs);
      // TODO: POST /admin/menu-del-dia/{seccion}/platos { platoId } (specs-backend/admin/BACKEND.md §6).
      return conErroresDeDominio(() =>
        aMenuDelDia(servidorMock.menuDelDia.agregarPlato(seccion, { platoId })),
      );
    },
    async quitarPlato(seccion, platoId) {
      await esperar(retrasoMs);
      // TODO: DELETE /admin/menu-del-dia/{seccion}/platos/{platoId} (specs-backend/admin/BACKEND.md §6).
      return conErroresDeDominio(() =>
        aMenuDelDia(servidorMock.menuDelDia.quitarPlato(seccion, platoId)),
      );
    },
    async cambiarDisponibilidad(seccion, platoId, activo) {
      await esperar(retrasoMs);
      // TODO: PATCH /admin/menu-del-dia/{seccion}/platos/{platoId} { activo } (specs-backend/admin/BACKEND.md §6).
      return conErroresDeDominio(() =>
        aMenuDelDia(servidorMock.menuDelDia.cambiarDisponibilidad(seccion, platoId, { activo })),
      );
    },
  };
}
