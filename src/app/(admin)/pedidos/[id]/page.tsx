import { notFound } from "next/navigation";
import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { PantallaDetallePedido } from "@/modulos/pedidos";
import { RUTAS } from "@/shared/config/routes";
import { esIdDeRuta } from "@/shared/utils/route-params";

export const metadata = metadataDeSeccion("pedidos");

export default async function PaginaDetallePedido({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!esIdDeRuta(id)) notFound();
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.pedidos)}>
      <PantallaDetallePedido id={id} />
    </RequiereRol>
  );
}
