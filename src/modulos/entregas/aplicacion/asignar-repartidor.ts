import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaIdEntrega, esquemaIdRepartidor, type EntregaResuelta } from "../dominio/entrega";
import type { RepositorioEntregas } from "../dominio/repositorio-entregas";

export async function asignarRepartidor(
  repositorio: RepositorioEntregas,
  pedidoId: unknown,
  repartidorId: unknown,
): Promise<EntregaResuelta> {
  return repositorio.asignar(
    validarEntradaDeUsuario(esquemaIdEntrega, pedidoId),
    validarEntradaDeUsuario(esquemaIdRepartidor, repartidorId),
  );
}
