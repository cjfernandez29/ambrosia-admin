import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioPedidos } from "../dominio/repositorio-pedidos";
import { crearRepositorioPedidosMock } from "./mocks/repositorio-pedidos-mock";

export function crearRepositorioPedidos(): RepositorioPedidos {
  // TODO: devolver crearRepositorioPedidosHttp() (GET y PATCH /admin/pedidos..., specs-backend/admin/BACKEND.md §8) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de pedidos todavía.");
  return crearRepositorioPedidosMock();
}
