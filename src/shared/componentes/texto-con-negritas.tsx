import { dividirNegritas } from "../utils/safe-text";

export function TextoConNegritas({ texto }: { texto: string }) {
  return (
    <>
      {dividirNegritas(texto).map((segmento, indice) =>
        segmento.negrita ? (
          <strong key={indice}>{segmento.texto}</strong>
        ) : (
          <span key={indice}>{segmento.texto}</span>
        ),
      )}
    </>
  );
}
