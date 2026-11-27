import { servidorMock } from "@/mock-server";
import { env } from "@/shared/config/env";
import { conErroresDeDominio } from "@/shared/infraestructura/con-errores-de-dominio";
import { esperar } from "@/shared/infraestructura/simulated-delay";
import type { RepositorioConfiguracion } from "../../dominio/repositorio-configuracion";
import { aConfiguracion } from "../mappers/mapeador-configuracion";

export function crearRepositorioConfiguracionMock(
  retrasoMs: number = env.retrasoMockMs,
): RepositorioConfiguracion {
  return {
    async obtener() {
      await esperar(retrasoMs);
      // TODO: GET /admin/configuracion (specs-backend/admin/BACKEND.md §4).
      return conErroresDeDominio(() => aConfiguracion(servidorMock.configuracion.obtener()));
    },
    async guardarPedidos(horario) {
      await esperar(retrasoMs);
      // TODO: PUT /admin/configuracion/pedidos (specs-backend/admin/BACKEND.md §4).
      return conErroresDeDominio(() =>
        aConfiguracion(servidorMock.configuracion.guardarPedidos(horario)),
      );
    },
    async guardarFranjas(franjas) {
      await esperar(retrasoMs);
      // TODO: PUT /admin/configuracion/franjas (specs-backend/admin/BACKEND.md §4).
      return conErroresDeDominio(() =>
        aConfiguracion(servidorMock.configuracion.guardarFranjas({ franjas })),
      );
    },
    async guardarZonas(zonas) {
      await esperar(retrasoMs);
      // TODO: PUT /admin/configuracion/zonas (specs-backend/admin/BACKEND.md §4).
      return conErroresDeDominio(() =>
        aConfiguracion(servidorMock.configuracion.guardarZonas({ zonas })),
      );
    },
    async guardarPuntosRecojo(puntosRecojo) {
      await esperar(retrasoMs);
      // TODO: PUT /admin/configuracion/puntos-recojo (specs-backend/admin/BACKEND.md §4).
      return conErroresDeDominio(() =>
        aConfiguracion(servidorMock.configuracion.guardarPuntosRecojo({ puntosRecojo })),
      );
    },
    async guardarMetodosPago(metodosPago) {
      await esperar(retrasoMs);
      // TODO: PUT /admin/configuracion/metodos-pago (specs-backend/admin/BACKEND.md §4).
      return conErroresDeDominio(() =>
        aConfiguracion(servidorMock.configuracion.guardarMetodosPago({ metodosPago })),
      );
    },
  };
}
