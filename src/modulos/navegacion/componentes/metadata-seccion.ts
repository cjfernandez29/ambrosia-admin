import type { Metadata } from "next";
import { textosNavegacion } from "./navegacion.textos";
import { buscarSeccion, type IdSeccion } from "./secciones-navegacion";

export function metadataDeSeccion(id: IdSeccion): Metadata {
  return { title: `${buscarSeccion(id).etiqueta} · ${textosNavegacion.sufijoMetadata}` };
}
