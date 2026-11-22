import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaHorarioPedidos, type Configuracion } from "../dominio/configuracion";
import type { RepositorioConfiguracion } from "../dominio/repositorio-configuracion";

export async function guardarHorarioPedidos(
  repositorio: RepositorioConfiguracion,
  entrada: unknown,
): Promise<Configuracion> {
  return repositorio.guardarPedidos(validarEntradaDeUsuario(esquemaHorarioPedidos, entrada));
}
