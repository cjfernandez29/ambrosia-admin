import { Suspense } from "react";
import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { PantallaPedidos } from "@/modulos/pedidos";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDeSeccion("pedidos");

export default function PaginaPedidos() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.pedidos)}>
      <Suspense>
        <PantallaPedidos />
      </Suspense>
    </RequiereRol>
  );
}
