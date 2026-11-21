import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaProvisional, metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("configuracion");

export default function PaginaConfiguracion() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.configuracion)}>
      <PantallaProvisional seccion="configuracion" />
    </RequiereRol>
  );
}
