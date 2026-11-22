import type { Pagina } from "@/shared/utils/pagination";
import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdCliente, esquemaNumeroPagina, type ComentarioCliente } from "../dominio/cliente";
import type { RepositorioClientes } from "../dominio/repositorio-clientes";

export async function listarComentariosCliente(
  repositorio: RepositorioClientes,
  id: unknown,
  pagina: unknown,
): Promise<Pagina<ComentarioCliente>> {
  return repositorio.comentarios(
    validarEntradaDeUsuario(esquemaIdCliente, id),
    validarEntradaDeUsuario(esquemaNumeroPagina, pagina),
  );
}
