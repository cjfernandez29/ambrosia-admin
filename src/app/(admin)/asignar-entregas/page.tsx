import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaAsignarEntregas } from "@/modulos/entregas";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("asignar");

export default function PaginaAsignarEntregas() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.asignarEntregas)}>
      <PantallaAsignarEntregas />
    </RequiereRol>
  );
}
