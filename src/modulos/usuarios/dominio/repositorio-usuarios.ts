import type { Pagina } from "@/shared/utils/pagination";
import type { CambiosUsuario, FiltroUsuarios, NuevoUsuario, UsuarioEquipo } from "./usuario-equipo";

export interface RepositorioUsuarios {
  listar(filtro: FiltroUsuarios): Promise<Pagina<UsuarioEquipo>>;
  crear(datos: NuevoUsuario): Promise<UsuarioEquipo>;
  editar(id: string, cambios: CambiosUsuario): Promise<UsuarioEquipo>;
  cambiarEstado(id: string, activo: boolean): Promise<UsuarioEquipo>;
}
