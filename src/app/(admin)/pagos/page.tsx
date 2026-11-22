import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { PantallaPagos } from "@/modulos/pagos";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("pagos");

export default function PaginaPagos() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.pagos)}>
      <PantallaPagos />
    </RequiereRol>
  );
}
