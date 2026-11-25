import type { Metadata } from "next";
import { textosNavegacion } from "./navegacion.textos";
import { buscarSeccion, type IdSeccion } from "./secciones-navegacion";

export function metadataDePagina(titulo: string): Metadata {
  return { title: `${titulo} · ${textosNavegacion.sufijoMetadata}` };
}

export function metadataDeSeccion(id: IdSeccion): Metadata {
  return metadataDePagina(buscarSeccion(id).etiqueta);
}
