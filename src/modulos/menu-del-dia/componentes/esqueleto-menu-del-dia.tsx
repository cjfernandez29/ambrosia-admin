import { EsqueletoLista } from "@/shared/componentes";

export function EsqueletoMenuDelDia({ etiqueta }: { etiqueta: string }) {
  return (
    <EsqueletoLista
      etiqueta={etiqueta}
      elementos={4}
      altoElemento={220}
      lineas={4}
      columnas={{ movil: "1fr", escritorio: "1fr 1fr" }}
    />
  );
}
