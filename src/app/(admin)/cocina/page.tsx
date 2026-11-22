import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaCocina } from "@/modulos/cocina";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("cocina");

export default function PaginaCocina() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.cocina)}>
      <PantallaCocina />
    </RequiereRol>
  );
}
