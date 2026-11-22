import type { ServicioImpresion } from "../dominio/servicio-impresion";
import { crearServicioImpresionNavegador } from "./impresion-navegador";

export function crearServicioImpresion(): ServicioImpresion {
  return crearServicioImpresionNavegador();
}
