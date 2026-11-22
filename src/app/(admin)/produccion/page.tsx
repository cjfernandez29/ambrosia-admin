import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { PantallaProduccion } from "@/modulos/produccion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("produccion");

export default function PaginaProduccion() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.produccion)}>
      <PantallaProduccion />
    </RequiereRol>
  );
}
