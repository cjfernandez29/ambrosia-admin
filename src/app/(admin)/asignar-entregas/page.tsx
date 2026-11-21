import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaProvisional, metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("asignar");

export default function PaginaAsignarEntregas() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.asignarEntregas)}>
      <PantallaProvisional seccion="asignar" />
    </RequiereRol>
  );
}
