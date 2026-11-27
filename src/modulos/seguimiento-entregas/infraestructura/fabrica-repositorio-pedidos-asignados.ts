import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioPedidosAsignados } from "../dominio/repositorio-pedidos-asignados";
import { crearRepositorioPedidosAsignadosMock } from "./mocks/repositorio-pedidos-asignados-mock";

export function crearRepositorioPedidosAsignados(): RepositorioPedidosAsignados {
  // TODO: devolver crearRepositorioPedidosAsignadosHttp() (GET /admin/entregas/asignados, specs-backend/admin/BACKEND.md §15) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de pedidos asignados todavía.");
  return crearRepositorioPedidosAsignadosMock();
}
