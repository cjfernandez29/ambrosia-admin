import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { PantallaSuscripciones } from "@/modulos/suscripciones";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("suscripciones");

export default function PaginaSuscripciones() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.suscripciones)}>
      <PantallaSuscripciones />
    </RequiereRol>
  );
}
