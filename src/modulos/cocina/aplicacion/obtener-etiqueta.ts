import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdPedido, type Etiqueta } from "../dominio/pedido-cocina";
import type { RepositorioCocina } from "../dominio/repositorio-cocina";

export async function obtenerEtiqueta(
  repositorio: RepositorioCocina,
  id: unknown,
): Promise<Etiqueta> {
  return repositorio.etiqueta(validarEntradaDeUsuario(esquemaIdPedido, id));
}
