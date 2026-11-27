import { EsqueletoTabla } from "@/shared/componentes";

export function EsqueletoUsuarios({ etiqueta }: { etiqueta: string }) {
  return <EsqueletoTabla etiqueta={etiqueta} columnas={5} filas={6} />;
}
