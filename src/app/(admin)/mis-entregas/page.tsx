import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaMisEntregas } from "@/modulos/entregas";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("misEntregas");

export default function PaginaMisEntregas() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.misEntregas)}>
      <PantallaMisEntregas />
    </RequiereRol>
  );
}
