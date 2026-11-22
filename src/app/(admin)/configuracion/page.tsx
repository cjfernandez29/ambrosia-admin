import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaConfiguracion } from "@/modulos/configuracion";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("configuracion");

export default function PaginaConfiguracion() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.configuracion)}>
      <PantallaConfiguracion />
    </RequiereRol>
  );
}
