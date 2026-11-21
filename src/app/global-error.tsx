"use client";

import { textosComunes } from "@/shared/textos/comunes.textos";

const textos = textosComunes.error;

export default function ErrorGlobal({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body>
        <main
          style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "80px 16px" }}
        >
          <h1>{textos.titulo}</h1>
          <p>{textos.texto}</p>
          <button type="button" onClick={reset}>
            {textos.reintentar}
          </button>
        </main>
      </body>
    </html>
  );
}
