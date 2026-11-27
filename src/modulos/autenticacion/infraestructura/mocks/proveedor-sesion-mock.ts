import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { ErrorNoAutenticado } from "@/shared/infraestructura/errors";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import type { ProveedorSesion } from "../../dominio/proveedor-sesion";
import { aErrorIngreso } from "../mappers/mapeador-error-ingreso";
import { aSesion } from "../mappers/mapeador-sesion";

export function crearProveedorSesionMock(retrasoMs: number = env.retrasoMockMs): ProveedorSesion {
  return {
    async iniciarSesion(credenciales) {
      await esperar(retrasoMs);
      try {
        // TODO: POST /admin/sesion { correo, contrasena } → cookie HttpOnly (specs-backend/admin/BACKEND.md §3).
        return conErroresDeDominio(() => aSesion(servidorMock.sesion.iniciar(credenciales)));
      } catch (error) {
        throw aErrorIngreso(error);
      }
    },
    async obtenerSesion() {
      await esperar(retrasoMs);
      try {
        // TODO: GET /admin/sesion (specs-backend/admin/BACKEND.md §3).
        return conErroresDeDominio(() => aSesion(servidorMock.sesion.obtener()));
      } catch (error) {
        if (error instanceof ErrorNoAutenticado) return null;
        throw error;
      }
    },
    async cerrarSesion() {
      await esperar(retrasoMs);
      // TODO: DELETE /admin/sesion (specs-backend/admin/BACKEND.md §3).
      conErroresDeDominio(() => servidorMock.sesion.cerrar());
    },
  };
}
