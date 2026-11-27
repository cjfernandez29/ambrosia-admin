import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioDashboard } from "../dominio/repositorio-dashboard";
import { crearRepositorioDashboardMock } from "./mocks/repositorio-dashboard-mock";

export function crearRepositorioDashboard(): RepositorioDashboard {
  // TODO: devolver crearRepositorioDashboardHttp() (GET /admin/dashboard y /admin/contadores, specs-backend/admin/BACKEND.md §13) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP del dashboard todavía.");
  return crearRepositorioDashboardMock();
}
