import { EsqueletoTabla } from "@/shared/componentes";

export function EsqueletoPedidosAsignados({ etiqueta }: { etiqueta: string }) {
  return <EsqueletoTabla etiqueta={etiqueta} columnas={8} filas={8} />;
}
