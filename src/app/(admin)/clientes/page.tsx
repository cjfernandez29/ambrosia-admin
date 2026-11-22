import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaClientes } from "@/modulos/clientes";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("clientes");

export default function PaginaClientes() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.clientes)}>
      <PantallaClientes />
    </RequiereRol>
  );
}
