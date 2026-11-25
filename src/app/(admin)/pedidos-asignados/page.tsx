import { Suspense } from "react";
import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { PantallaPedidosAsignados } from "@/modulos/seguimiento-entregas";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("pedidosAsignados");

export default function PaginaPedidosAsignados() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.pedidosAsignados)}>
      <Suspense>
        <PantallaPedidosAsignados />
      </Suspense>
    </RequiereRol>
  );
}
