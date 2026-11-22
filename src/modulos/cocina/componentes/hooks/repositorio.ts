import { crearRepositorioCocina } from "../../infraestructura/fabrica-repositorio-cocina";
import { crearServicioImpresion } from "../../infraestructura/fabrica-servicio-impresion";

export const repositorioCocina = crearRepositorioCocina();
export const servicioImpresion = crearServicioImpresion();
