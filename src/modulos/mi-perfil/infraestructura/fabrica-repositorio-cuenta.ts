import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioCuenta } from "../dominio/repositorio-cuenta";
import { crearRepositorioCuentaMock } from "./mocks/repositorio-cuenta-mock";

export function crearRepositorioCuenta(): RepositorioCuenta {
  // TODO: devolver crearRepositorioCuentaHttp() (PUT /admin/me/contrasena, specs-backend/admin/BACKEND.md §14) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de la cuenta todavía.");
  return crearRepositorioCuentaMock();
}
