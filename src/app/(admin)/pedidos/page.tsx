import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaProvisional, metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("pedidos");

export default function PaginaPedidos() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.pedidos)}>
      <PantallaProvisional seccion="pedidos" />
    </RequiereRol>
  );
}
