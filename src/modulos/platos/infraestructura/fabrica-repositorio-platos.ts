import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioPlatos } from "../dominio/repositorio-platos";
import { crearRepositorioPlatosMock } from "./mocks/repositorio-platos-mock";

export function crearRepositorioPlatos(): RepositorioPlatos {
  // TODO: devolver crearRepositorioPlatosHttp() (GET, POST y PUT /admin/platos, specs-backend/admin/BACKEND.md §5) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de platos todavía.");
  return crearRepositorioPlatosMock();
}
