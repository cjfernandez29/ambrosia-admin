import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaMenuDelDia } from "@/modulos/menu-del-dia";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("menuDelDia");

export default function PaginaMenuDelDia() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.menuDelDia)}>
      <PantallaMenuDelDia />
    </RequiereRol>
  );
}
