import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioPagos } from "../dominio/repositorio-pagos";
import { crearRepositorioPagosMock } from "./mocks/repositorio-pagos-mock";

export function crearRepositorioPagos(): RepositorioPagos {
  // TODO: devolver crearRepositorioPagosHttp() (GET y POST /admin/pagos/..., specs-backend/admin/BACKEND.md §9) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de pagos todavía.");
  return crearRepositorioPagosMock();
}
