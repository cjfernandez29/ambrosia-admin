import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioUsuarios } from "../dominio/repositorio-usuarios";
import { crearRepositorioUsuariosMock } from "./mocks/repositorio-usuarios-mock";

export function crearRepositorioUsuarios(): RepositorioUsuarios {
  // TODO: devolver crearRepositorioUsuariosHttp() (GET, POST, PUT y PATCH /admin/usuarios..., specs-backend/admin/BACKEND.md §2) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de usuarios todavía.");
  return crearRepositorioUsuariosMock();
}
