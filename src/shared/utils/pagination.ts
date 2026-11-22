export const SALTO_PAGINAS = "salto" as const;

export type ElementoPaginacion = number | typeof SALTO_PAGINAS;

export interface Paginacion {
  pagina: number;
  totalPaginas: number;
  desde: number;
  hasta: number;
  total: number;
  hayAnterior: boolean;
  haySiguiente: boolean;
  elementos: ElementoPaginacion[];
}

function enteroNoNegativo(valor: number, nombre: string): number {
  if (!Number.isFinite(valor) || valor < 0) throw new Error(`${nombre} inválido: ${valor}`);
  return Math.floor(valor);
}

export function calcularPaginacion(total: number, porPagina: number, pagina: number): Paginacion {
  const totalSeguro = enteroNoNegativo(total, "Total");
  const tamano = enteroNoNegativo(porPagina, "Tamaño de página");
  if (tamano < 1) throw new Error(`Tamaño de página inválido: ${porPagina}`);
  const totalPaginas = Math.max(1, Math.ceil(totalSeguro / tamano));
  const actual = Math.min(
    Math.max(1, Number.isFinite(pagina) ? Math.floor(pagina) : 1),
    totalPaginas,
  );
  const visible = (numero: number) => numero <= 2 || numero > totalPaginas - 2 || numero === actual;

  const elementos: ElementoPaginacion[] = [];
  let ultimoVisible = 0;
  for (let numero = 1; numero <= totalPaginas; numero++) {
    if (!visible(numero)) continue;
    if (ultimoVisible && numero - ultimoVisible > 1) elementos.push(SALTO_PAGINAS);
    elementos.push(numero);
    ultimoVisible = numero;
  }

  return {
    pagina: actual,
    totalPaginas,
    desde: totalSeguro === 0 ? 0 : (actual - 1) * tamano + 1,
    hasta: Math.min(actual * tamano, totalSeguro),
    total: totalSeguro,
    hayAnterior: actual > 1,
    haySiguiente: actual < totalPaginas,
    elementos,
  };
}

export interface Pagina<T> {
  items: T[];
  total: number;
  pagina: number;
  tamano: number;
}
