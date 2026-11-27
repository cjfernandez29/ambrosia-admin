import { EsqueletoTabla } from "@/shared/componentes";

export function EsqueletoClientes({ etiqueta }: { etiqueta: string }) {
  return <EsqueletoTabla etiqueta={etiqueta} columnas={5} filas={10} />;
}
