import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdCliente, type ClienteFicha } from "../dominio/cliente";
import type { RepositorioClientes } from "../dominio/repositorio-clientes";

export async function obtenerCliente(
  repositorio: RepositorioClientes,
  id: unknown,
): Promise<ClienteFicha> {
  return repositorio.obtener(validarEntradaDeUsuario(esquemaIdCliente, id));
}
