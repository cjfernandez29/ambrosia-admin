import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioConfiguracion } from "../dominio/repositorio-configuracion";
import { crearRepositorioConfiguracionMock } from "./mocks/repositorio-configuracion-mock";

export function crearRepositorioConfiguracion(): RepositorioConfiguracion {
  // TODO: devolver crearRepositorioConfiguracionHttp() (GET y PUT /admin/configuracion/..., specs-backend/admin/BACKEND.md §4) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de configuración todavía.");
  return crearRepositorioConfiguracionMock();
}
