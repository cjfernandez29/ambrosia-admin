import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaProvisional, metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("dashboard");

export default function PaginaDashboard() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.dashboard)}>
      <PantallaProvisional seccion="dashboard" />
    </RequiereRol>
  );
}
