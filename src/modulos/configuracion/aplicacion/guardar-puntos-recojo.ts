import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaPuntosRecojo, type Configuracion } from "../dominio/configuracion";
import type { RepositorioConfiguracion } from "../dominio/repositorio-configuracion";

export async function guardarPuntosRecojo(
  repositorio: RepositorioConfiguracion,
  entrada: unknown,
): Promise<Configuracion> {
  return repositorio.guardarPuntosRecojo(validarEntradaDeUsuario(esquemaPuntosRecojo, entrada));
}
