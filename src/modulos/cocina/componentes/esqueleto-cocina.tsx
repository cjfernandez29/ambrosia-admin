import { EsqueletoLista } from "@/shared/componentes";

export function EsqueletoCocina({ etiqueta }: { etiqueta: string }) {
  return (
    <EsqueletoLista
      etiqueta={etiqueta}
      elementos={4}
      altoElemento={320}
      lineas={5}
      columnas={{
        movil: "1fr",
        tablet: "repeat(2, minmax(0, 1fr))",
        escritorio: "repeat(4, minmax(0, 1fr))",
      }}
    />
  );
}
