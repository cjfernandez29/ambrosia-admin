import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaProvisional, metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("clientes");

export default function PaginaClientes() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.clientes)}>
      <PantallaProvisional seccion="clientes" />
    </RequiereRol>
  );
}
