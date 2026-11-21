import { describe, expect, it } from "vitest";
import { dividirNegritas, LONGITUD_MAXIMA_TEXTO_SEGURO } from "@/shared/utils/safe-text";

describe("dividirNegritas", () => {
  it("reconoce una negrita simple", () => {
    expect(dividirNegritas("Tu almuerzo es de **1,075 kcal** hoy")).toEqual([
      { texto: "Tu almuerzo es de ", negrita: false },
      { texto: "1,075 kcal", negrita: true },
      { texto: " hoy", negrita: false },
    ]);
  });

  it("reconoce varias negritas", () => {
    expect(dividirNegritas("**IMC 26.4** y **2,064 kcal**")).toEqual([
      { texto: "IMC 26.4", negrita: true },
      { texto: " y ", negrita: false },
      { texto: "2,064 kcal", negrita: true },
    ]);
  });

  it("deja como texto los asteriscos sin cerrar", () => {
    expect(dividirNegritas("Hola **Carlos")).toEqual([{ texto: "Hola **Carlos", negrita: false }]);
    expect(dividirNegritas("a * b")).toEqual([{ texto: "a * b", negrita: false }]);
  });

  it("no anida: cada par cerrado se toma de izquierda a derecha", () => {
    expect(dividirNegritas("**a **b** c**")).toEqual([
      { texto: "a ", negrita: true },
      { texto: "b", negrita: false },
      { texto: " c", negrita: true },
    ]);
  });

  it("junta negritas pegadas en un solo segmento", () => {
    expect(dividirNegritas("**1,075****kcal**")).toEqual([{ texto: "1,075kcal", negrita: true }]);
  });

  it("no convierte un par vacío", () => {
    expect(dividirNegritas("****")).toEqual([{ texto: "****", negrita: false }]);
  });

  it("deja HTML como texto plano", () => {
    const segmentos = dividirNegritas('<script>alert("x")</script> **&amp;**');
    expect(segmentos).toEqual([
      { texto: '<script>alert("x")</script> ', negrita: false },
      { texto: "&amp;", negrita: true },
    ]);
  });

  it("devuelve una lista vacía con texto vacío", () => {
    expect(dividirNegritas("")).toEqual([]);
  });

  it("recorta al límite de caracteres", () => {
    const largo = "a".repeat(LONGITUD_MAXIMA_TEXTO_SEGURO + 500);
    const segmentos = dividirNegritas(largo);
    expect(segmentos).toHaveLength(1);
    expect(segmentos[0]?.texto).toHaveLength(LONGITUD_MAXIMA_TEXTO_SEGURO);
  });

  it("una negrita cortada por el límite queda como texto", () => {
    const texto = `${"a".repeat(LONGITUD_MAXIMA_TEXTO_SEGURO - 4)}**hola**`;
    expect(dividirNegritas(texto).every((segmento) => !segmento.negrita)).toBe(true);
  });
});
