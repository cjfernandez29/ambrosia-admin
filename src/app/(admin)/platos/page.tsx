import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaProvisional, metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("platos");

export default function PaginaPlatos() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.platos)}>
      <PantallaProvisional seccion="platos" />
    </RequiereRol>
  );
}
