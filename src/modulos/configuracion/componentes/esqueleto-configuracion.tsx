import { EsqueletoLista } from "@/shared/componentes";

export function EsqueletoConfiguracion({ etiqueta }: { etiqueta: string }) {
  return (
    <EsqueletoLista
      etiqueta={etiqueta}
      elementos={5}
      altoElemento={230}
      lineas={5}
      columnas={{ movil: "1fr", escritorio: "repeat(2, minmax(0, 1fr))" }}
    />
  );
}
