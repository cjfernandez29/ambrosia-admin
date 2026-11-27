import { EsqueletoLista, EsqueletoTabla } from "@/shared/componentes";

export function EsqueletoPagosPendientes({ etiqueta }: { etiqueta: string }) {
  return (
    <EsqueletoLista
      etiqueta={etiqueta}
      elementos={3}
      altoElemento={260}
      lineas={5}
      columnas={{
        movil: "1fr",
        tablet: "repeat(2, minmax(0, 1fr))",
        escritorioAmplio: "repeat(3, minmax(0, 1fr))",
      }}
    />
  );
}

export function EsqueletoPagosConfirmados({ etiqueta }: { etiqueta: string }) {
  return <EsqueletoTabla etiqueta={etiqueta} columnas={5} filas={5} />;
}
