import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaProvisional, metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("usuarios");

export default function PaginaUsuarios() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.usuarios)}>
      <PantallaProvisional seccion="usuarios" />
    </RequiereRol>
  );
}
