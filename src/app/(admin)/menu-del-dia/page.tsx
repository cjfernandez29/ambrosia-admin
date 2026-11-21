import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaProvisional, metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("menuDelDia");

export default function PaginaMenuDelDia() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.menuDelDia)}>
      <PantallaProvisional seccion="menuDelDia" />
    </RequiereRol>
  );
}
