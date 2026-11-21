import { describe, expect, it } from "vitest";
import { SALTO_PAGINAS, calcularPaginacion } from "@/shared/utils/pagination";

describe("calcularPaginacion", () => {
  it("calcula el rango de la primera página", () => {
    expect(calcularPaginacion(46, 10, 1)).toEqual({
      pagina: 1,
      totalPaginas: 5,
      desde: 1,
      hasta: 10,
      total: 46,
      hayAnterior: false,
      haySiguiente: true,
      elementos: [1, 2, SALTO_PAGINAS, 4, 5],
    });
  });

  it("muestra la página actual y salta las intermedias", () => {
    expect(calcularPaginacion(100, 10, 5).elementos).toEqual([
      1,
      2,
      SALTO_PAGINAS,
      5,
      SALTO_PAGINAS,
      9,
      10,
    ]);
  });

  it("no agrega salto cuando las páginas son consecutivas", () => {
    expect(calcularPaginacion(40, 10, 2).elementos).toEqual([1, 2, 3, 4]);
  });

  it("ajusta la página fuera de rango y la última página", () => {
    const ultima = calcularPaginacion(46, 10, 99);
    expect(ultima.pagina).toBe(5);
    expect(ultima.desde).toBe(41);
    expect(ultima.hasta).toBe(46);
    expect(ultima.haySiguiente).toBe(false);
    expect(calcularPaginacion(46, 10, 0).pagina).toBe(1);
    expect(calcularPaginacion(46, 10, Number.NaN).pagina).toBe(1);
  });

  it("maneja una lista vacía", () => {
    expect(calcularPaginacion(0, 10, 1)).toMatchObject({
      pagina: 1,
      totalPaginas: 1,
      desde: 0,
      hasta: 0,
      elementos: [1],
    });
  });

  it("rechaza valores inválidos", () => {
    expect(() => calcularPaginacion(-1, 10, 1)).toThrow();
    expect(() => calcularPaginacion(10, 0, 1)).toThrow();
    expect(() => calcularPaginacion(Number.POSITIVE_INFINITY, 10, 1)).toThrow();
  });
});
