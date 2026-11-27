import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioMenuDelDia } from "../dominio/repositorio-menu-del-dia";
import { crearRepositorioMenuDelDiaMock } from "./mocks/repositorio-menu-del-dia-mock";

export function crearRepositorioMenuDelDia(): RepositorioMenuDelDia {
  // TODO: devolver crearRepositorioMenuDelDiaHttp() (/admin/menu-del-dia, specs-backend/admin/BACKEND.md §6) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP del menú del día todavía.");
  return crearRepositorioMenuDelDiaMock();
}
