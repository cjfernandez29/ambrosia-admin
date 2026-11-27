import { EsqueletoTabla, EsqueletoTarjeta } from "@/shared/componentes";

export function EsqueletoPedidos({ etiqueta }: { etiqueta: string }) {
  return <EsqueletoTabla etiqueta={etiqueta} columnas={7} filas={10} />;
}

export function EsqueletoDetallePedido({ etiqueta }: { etiqueta: string }) {
  return <EsqueletoTarjeta etiqueta={etiqueta} alto={360} lineas={9} />;
}
