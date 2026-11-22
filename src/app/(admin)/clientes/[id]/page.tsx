import { notFound } from "next/navigation";
import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaFichaCliente } from "@/modulos/clientes";
import { metadataDeSeccion } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";
import { esIdDeRuta } from "@/shared/utils/route-params";

export const metadata = metadataDeSeccion("clientes");

export default async function PaginaFichaCliente({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!esIdDeRuta(id)) notFound();
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.clientes)}>
      <PantallaFichaCliente id={id} />
    </RequiereRol>
  );
}
