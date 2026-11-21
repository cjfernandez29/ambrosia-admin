"use client";

import { ContenedorPantalla, EstadoError } from "@/shared/componentes";

export default function PaginaErrorAdmin({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ContenedorPantalla>
      <EstadoError alReintentar={reset} />
    </ContenedorPantalla>
  );
}
