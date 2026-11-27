import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioClientes } from "../dominio/repositorio-clientes";
import { crearRepositorioClientesMock } from "./mocks/repositorio-clientes-mock";

export function crearRepositorioClientes(): RepositorioClientes {
  // TODO: devolver crearRepositorioClientesHttp() (GET /admin/clientes..., specs-backend/admin/BACKEND.md §7) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de clientes todavía.");
  return crearRepositorioClientesMock();
}
