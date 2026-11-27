import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioEntregas } from "../dominio/repositorio-entregas";
import { crearRepositorioEntregasMock } from "./mocks/repositorio-entregas-mock";

export function crearRepositorioEntregas(): RepositorioEntregas {
  // TODO: devolver crearRepositorioEntregasHttp() (GET y POST /admin/entregas..., specs-backend/admin/BACKEND.md §12) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de entregas todavía.");
  return crearRepositorioEntregasMock();
}
