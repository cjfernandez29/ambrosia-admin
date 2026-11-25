import { describe, expect, it } from "vitest";
import {
  calcularKcalMacros,
  esquemaDatosCategoria,
  esquemaDatosPlato,
  etiquetaCantidad,
  sumaMacros,
  unidadDeCategoria,
  type DatosPlato,
} from "../../dominio/plato";
import { CATEGORIAS_DE_PRUEBA, DATOS_PLATO_VALIDOS } from "../fakes/repositorio-platos-fake";

function con(cambios: Partial<DatosPlato>): DatosPlato {
  return { ...DATOS_PLATO_VALIDOS, ...cambios };
}

describe("esquemaDatosPlato", () => {
  it("acepta un plato válido por 100 g", () => {
    expect(esquemaDatosPlato.safeParse(DATOS_PLATO_VALIDOS).success).toBe(true);
  });

  it.each([
    ["nombre corto", con({ nombre: "A" })],
    ["precio cero", con({ precioCentimos: 0 })],
    ["gramos negativos", con({ proteinaG: -1 })],
    ["gramos sobre 100", con({ grasaG: 101 })],
    ["más de un decimal", con({ proteinaG: 10.25 })],
    ["suma de macros sobre 100", con({ proteinaG: 50, carbohidratosG: 40, grasaG: 11 })],
    ["categoría vacía", con({ categoria: "" })],
    ["servicio desconocido", { ...DATOS_PLATO_VALIDOS, servicio: "cena" }],
  ])("rechaza %s", (_caso, entrada) => {
    expect(esquemaDatosPlato.safeParse(entrada).success).toBe(false);
  });

  it("acepta categorías creadas por el administrador", () => {
    expect(esquemaDatosPlato.safeParse(con({ categoria: "desayunos" })).success).toBe(true);
  });
});

describe("esquemaDatosCategoria", () => {
  it("pide nombre y unidad g o ml", () => {
    expect(esquemaDatosCategoria.safeParse({ nombre: "Desayunos", unidad: "g" }).success).toBe(
      true,
    );
    expect(esquemaDatosCategoria.safeParse({ nombre: "Jugos", unidad: "ml" }).success).toBe(true);
    expect(esquemaDatosCategoria.safeParse({ nombre: "D", unidad: "g" }).success).toBe(false);
    expect(esquemaDatosCategoria.safeParse({ nombre: "Desayunos", unidad: "kg" }).success).toBe(
      false,
    );
  });
});

describe("calcularKcalMacros", () => {
  it("usa 4 kcal por gramo de proteína y carbohidrato y 9 por gramo de grasa", () => {
    expect(calcularKcalMacros({ proteinaG: 10, carbohidratosG: 20, grasaG: 5 })).toEqual({
      proteinaG: 10,
      carbohidratosG: 20,
      grasaG: 5,
      proteinaKcal: 40,
      carbohidratosKcal: 80,
      grasaKcal: 45,
      kcal: 165,
    });
  });

  it("redondea las kcal de cada macro", () => {
    expect(calcularKcalMacros({ proteinaG: 15.4, carbohidratosG: 0, grasaG: 4.9 }).kcal).toBe(106);
  });
});

describe("sumaMacros", () => {
  it("suma con un decimal", () => {
    expect(sumaMacros({ proteinaG: 0.1, carbohidratosG: 0.2, grasaG: 0 })).toBe(0.3);
  });
});

describe("etiquetaCantidad", () => {
  it("es 100 de la unidad o la porción fija", () => {
    expect(etiquetaCantidad({ unidad: "g", porcionFija: null })).toBe("100 g");
    expect(etiquetaCantidad({ unidad: "ml", porcionFija: null })).toBe("100 ml");
    expect(etiquetaCantidad({ unidad: "g", porcionFija: 150 })).toBe("150 g");
  });
});

describe("unidadDeCategoria", () => {
  it("usa la unidad de la categoría y g si no la conoce", () => {
    expect(unidadDeCategoria(CATEGORIAS_DE_PRUEBA, "bebida")).toBe("ml");
    expect(unidadDeCategoria(CATEGORIAS_DE_PRUEBA, "plato")).toBe("g");
    expect(unidadDeCategoria(CATEGORIAS_DE_PRUEBA, "otra")).toBe("g");
  });
});
