import { EsqueletoLista } from "@/shared/componentes";

export function EsqueletoProduccion({ etiqueta }: { etiqueta: string }) {
  return (
    <EsqueletoLista
      etiqueta={etiqueta}
      elementos={4}
      altoElemento={180}
      lineas={4}
      columnas={{ movil: "1fr", tablet: "repeat(2, minmax(0, 1fr))" }}
    />
  );
}
