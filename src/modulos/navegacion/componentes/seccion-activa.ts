import { coincideRuta } from "@/modulos/autenticacion";
import { seccionesNavegacion, type IdSeccion } from "./secciones-navegacion";

export function obtenerSeccionActiva(ruta: string): IdSeccion | null {
  return seccionesNavegacion.find((seccion) => coincideRuta(ruta, seccion.ruta))?.id ?? null;
}
