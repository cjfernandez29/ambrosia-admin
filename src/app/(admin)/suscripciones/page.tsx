import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaProvisional, metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("suscripciones");

export default function PaginaSuscripciones() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.suscripciones)}>
      <PantallaProvisional seccion="suscripciones" />
    </RequiereRol>
  );
}
