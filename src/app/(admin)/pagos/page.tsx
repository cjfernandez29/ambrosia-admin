import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaProvisional, metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("pagos");

export default function PaginaPagos() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.pagos)}>
      <PantallaProvisional seccion="pagos" />
    </RequiereRol>
  );
}
