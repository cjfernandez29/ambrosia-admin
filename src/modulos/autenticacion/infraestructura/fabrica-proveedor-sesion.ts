import { USAR_MOCKS } from "@/shared/config/flags";
import type { ProveedorSesion } from "../dominio/proveedor-sesion";
import { crearProveedorSesionMock } from "./mocks/proveedor-sesion-mock";

export function crearProveedorSesion(): ProveedorSesion {
  // TODO: devolver crearProveedorSesionHttp() (POST/GET/DELETE /admin/sesion con cookie HttpOnly, specs-backend/admin/BACKEND.md §3) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de sesión todavía.");
  return crearProveedorSesionMock();
}
