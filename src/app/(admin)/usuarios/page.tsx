import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { PantallaUsuarios } from "@/modulos/usuarios";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("usuarios");

export default function PaginaUsuarios() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.usuarios)}>
      <PantallaUsuarios />
    </RequiereRol>
  );
}
