import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioMisEntregas } from "../dominio/repositorio-mis-entregas";
import { crearRepositorioMisEntregasMock } from "./mocks/repositorio-mis-entregas-mock";

export function crearRepositorioMisEntregas(): RepositorioMisEntregas {
  // TODO: devolver crearRepositorioMisEntregasHttp() (GET y POST /admin/mis-entregas..., specs-backend/admin/BACKEND.md §12) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de mis entregas todavía.");
  return crearRepositorioMisEntregasMock();
}
