import { RequiereRol, rolesQuePuedenVer } from "@/modulos/autenticacion";
import { PantallaMiPerfil, textosMiPerfil } from "@/modulos/mi-perfil";
import { metadataDePagina } from "@/modulos/navegacion";
import { RUTAS } from "@/shared/config/routes";

export const metadata = metadataDePagina(textosMiPerfil.titulo);

export default function PaginaMiPerfil() {
  return (
    <RequiereRol roles={rolesQuePuedenVer(RUTAS.miPerfil)}>
      <PantallaMiPerfil />
    </RequiereRol>
  );
}
