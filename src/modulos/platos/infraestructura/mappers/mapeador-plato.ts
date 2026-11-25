import {
  esquemaCategoriaPlatoDto,
  esquemaPaginaDe,
  esquemaPlatoCatalogoDto,
  esquemaSiguienteCodigoPlatoDto,
} from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import type { Pagina } from "@/shared/utils/pagination";
import type { CategoriaPlato, PlatoCatalogo } from "../../dominio/plato";

export const CODIGO_RESPUESTA_INVALIDA = "RESPUESTA_INVALIDA";

function respuestaInvalida(mensaje: string, causa: unknown): ErrorAplicacion {
  return new ErrorAplicacion(CODIGO_RESPUESTA_INVALIDA, mensaje, { cause: causa });
}

export function aPlatoCatalogo(dto: unknown): PlatoCatalogo {
  const recibido = esquemaPlatoCatalogoDto.safeParse(dto);
  if (!recibido.success) throw respuestaInvalida("El plato recibido no es válido.", recibido.error);
  return recibido.data;
}

const esquemaPaginaPlatos = esquemaPaginaDe(esquemaPlatoCatalogoDto);

export function aPaginaPlatos(dto: unknown): Pagina<PlatoCatalogo> {
  const recibido = esquemaPaginaPlatos.safeParse(dto);
  if (!recibido.success)
    throw respuestaInvalida("La lista de platos no es válida.", recibido.error);
  return recibido.data;
}

export function aSiguienteCodigo(dto: unknown): string {
  const recibido = esquemaSiguienteCodigoPlatoDto.safeParse(dto);
  if (!recibido.success)
    throw respuestaInvalida("El código del plato no es válido.", recibido.error);
  return recibido.data.codigo;
}

export function aCategoriaPlato(dto: unknown): CategoriaPlato {
  const recibido = esquemaCategoriaPlatoDto.safeParse(dto);
  if (!recibido.success)
    throw respuestaInvalida("La categoría recibida no es válida.", recibido.error);
  return recibido.data;
}

const esquemaListaCategorias = esquemaCategoriaPlatoDto.array();

export function aCategoriasPlato(dto: unknown): CategoriaPlato[] {
  const recibido = esquemaListaCategorias.safeParse(dto);
  if (!recibido.success)
    throw respuestaInvalida("Las categorías recibidas no son válidas.", recibido.error);
  return recibido.data;
}
