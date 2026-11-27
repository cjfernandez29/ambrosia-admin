import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioProduccion } from "../dominio/repositorio-produccion";
import { crearRepositorioProduccionMock } from "./mocks/repositorio-produccion-mock";

export function crearRepositorioProduccion(): RepositorioProduccion {
  // TODO: devolver crearRepositorioProduccionHttp() (GET /admin/produccion, specs-backend/admin/BACKEND.md §11) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de producción todavía.");
  return crearRepositorioProduccionMock();
}
