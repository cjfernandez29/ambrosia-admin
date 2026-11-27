import { EsqueletoLista } from "@/shared/componentes";

export function EsqueletoEntregas({ etiqueta }: { etiqueta: string }) {
  return (
    <EsqueletoLista
      etiqueta={etiqueta}
      elementos={3}
      lineas={4}
      columnas={{ movil: "1fr", escritorio: "repeat(2, minmax(0, 1fr))" }}
    />
  );
}
