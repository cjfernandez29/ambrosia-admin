import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaFranjas, type Configuracion } from "../dominio/configuracion";
import type { RepositorioConfiguracion } from "../dominio/repositorio-configuracion";

export async function guardarFranjas(
  repositorio: RepositorioConfiguracion,
  entrada: unknown,
): Promise<Configuracion> {
  return repositorio.guardarFranjas(validarEntradaDeUsuario(esquemaFranjas, entrada));
}
