import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { PantallaPlatos } from "@/modulos/platos";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("platos");

export default function PaginaPlatos() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.platos)}>
      <PantallaPlatos />
    </RequiereRol>
  );
}
