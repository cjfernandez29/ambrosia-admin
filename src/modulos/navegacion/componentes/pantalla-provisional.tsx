import { PantallaPendiente } from "@/shared/componentes";
import { EncabezadoPagina } from "./encabezado-pagina";
import { buscarSeccion, type IdSeccion } from "./secciones-navegacion";

export function PantallaProvisional({ seccion }: { seccion: IdSeccion }) {
  const { etiqueta } = buscarSeccion(seccion);
  return (
    <PantallaPendiente titulo={etiqueta} encabezado={<EncabezadoPagina titulo={etiqueta} />} />
  );
}
