import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioCocina } from "../dominio/repositorio-cocina";
import { crearRepositorioCocinaMock } from "./mocks/repositorio-cocina-mock";

export function crearRepositorioCocina(): RepositorioCocina {
  // TODO: devolver crearRepositorioCocinaHttp() (GET y POST /admin/cocina/pedidos..., specs-backend/admin/BACKEND.md §10) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de cocina todavía.");
  return crearRepositorioCocinaMock();
}
