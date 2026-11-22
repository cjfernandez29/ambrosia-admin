import { describe, expect, it } from "vitest";
import {
  esquemaDatosPlato,
  esquemaDatosPrevia,
  etiquetaCantidad,
  type DatosPlato,
} from "../../dominio/plato";
import { DATOS_PLATO_VALIDOS } from "../fakes/repositorio-platos-fake";

function con(cambios: Partial<DatosPlato>): DatosPlato {
  return { ...DATOS_PLATO_VALIDOS, ...cambios };
}

const componente = DATOS_PLATO_VALIDOS.componentes[0]!;

describe("esquemaDatosPlato", () => {
  it("acepta un plato válido", () => {
    expect(esquemaDatosPlato.safeParse(DATOS_PLATO_VALIDOS).success).toBe(true);
  });

  it.each([
    ["nombre corto", con({ nombre: "A" })],
    ["precio cero", con({ precioCentimos: 0 })],
    ["sin componentes", con({ componentes: [] })],
    ["gramos en cero", con({ componentes: [{ ...componente, gramos: 0 }] })],
    ["gramos sobre 2000", con({ componentes: [{ ...componente, gramos: 2001 }] })],
    ["gramos decimales", con({ componentes: [{ ...componente, gramos: 10.5 }] })],
    ["categoría desconocida", { ...DATOS_PLATO_VALIDOS, categoria: "otra" }],
    [
      "componentes repetidos",
      con({ componentes: [componente, { ...componente, nombre: "gallina" }] }),
    ],
    [
      "más de 20 componentes",
      con({
        componentes: Array.from({ length: 21 }, (_, i) => ({ ...componente, nombre: `Comp ${i}` })),
      }),
    ],
    [
      "intercambio de un componente que no existe",
      con({ intercambios: [{ de: "Otro", a: "Papa" }] }),
    ],
  ])("rechaza %s", (_caso, entrada) => {
    expect(esquemaDatosPlato.safeParse(entrada).success).toBe(false);
  });

  it("acepta intercambios de componentes existentes", () => {
    const entrada = con({ intercambios: [{ de: "Gallina", a: "Pavo" }] });
    expect(esquemaDatosPlato.safeParse(entrada).success).toBe(true);
  });
});

describe("esquemaDatosPrevia", () => {
  it("limita las kcal del cliente", () => {
    const base = { kcalBebida: 0, componentes: [componente] };
    expect(esquemaDatosPrevia.safeParse({ ...base, kcalCliente: 600 }).success).toBe(true);
    expect(esquemaDatosPrevia.safeParse({ ...base, kcalCliente: 100 }).success).toBe(false);
    expect(esquemaDatosPrevia.safeParse({ ...base, kcalCliente: 3000 }).success).toBe(false);
  });
});

describe("etiquetaCantidad", () => {
  it("une cantidad y unidad", () => {
    expect(etiquetaCantidad({ cantidadBase: 250, unidad: "ml" })).toBe("250 ml");
  });
});
