import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaProvisional, metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("produccion");

export default function PaginaProduccion() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.produccion)}>
      <PantallaProvisional seccion="produccion" />
    </RequiereRol>
  );
}
