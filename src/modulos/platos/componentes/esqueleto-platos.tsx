import { EsqueletoTabla } from "@/shared/componentes";

export function EsqueletoPlatos({ etiqueta }: { etiqueta: string }) {
  return <EsqueletoTabla etiqueta={etiqueta} columnas={6} filas={10} />;
}
