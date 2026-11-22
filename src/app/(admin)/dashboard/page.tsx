import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaDashboard } from "@/modulos/dashboard";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("dashboard");

export default function PaginaDashboard() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.dashboard)}>
      <PantallaDashboard />
    </RequiereRol>
  );
}
