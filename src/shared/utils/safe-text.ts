export const LONGITUD_MAXIMA_TEXTO_SEGURO = 2000;

export interface SegmentoTexto {
  texto: string;
  negrita: boolean;
}

const PATRON_NEGRITA = /\*\*((?:(?!\*\*)[\s\S])+?)\*\*/g;

function agregar(segmentos: SegmentoTexto[], texto: string, negrita: boolean): void {
  if (texto === "") return;
  const ultimo = segmentos.at(-1);
  if (ultimo && ultimo.negrita === negrita) {
    ultimo.texto += texto;
    return;
  }
  segmentos.push({ texto, negrita });
}

export function dividirNegritas(texto: string): SegmentoTexto[] {
  const recortado = texto.slice(0, LONGITUD_MAXIMA_TEXTO_SEGURO);
  const segmentos: SegmentoTexto[] = [];
  let desde = 0;

  for (const coincidencia of recortado.matchAll(PATRON_NEGRITA)) {
    const inicio = coincidencia.index;
    agregar(segmentos, recortado.slice(desde, inicio), false);
    agregar(segmentos, coincidencia[1] ?? "", true);
    desde = inicio + coincidencia[0].length;
  }
  agregar(segmentos, recortado.slice(desde), false);

  return segmentos;
}
