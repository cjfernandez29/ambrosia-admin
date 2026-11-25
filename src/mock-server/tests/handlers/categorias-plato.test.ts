import { beforeEach, describe, expect, it } from "vitest";
import { esErrorApi } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { slugCategoria } from "@/mock-server/handlers/categorias-plato";

const categorias = servidorMock.categoriasPlato;

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (esErrorApi(e)) return { estado: e.estado, codigo: e.codigo, campos: e.campos };
    throw e;
  }
  throw new Error("no lanzó");
}

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("slugCategoria", () => {
  it("quita tildes, espacios y símbolos", () => {
    expect(slugCategoria("Desayunos")).toBe("desayunos");
    expect(slugCategoria("  Jugos & Más ")).toBe("jugos-mas");
    expect(slugCategoria("!!!")).toBe("");
  });
});

describe("handlerCategoriasPlato", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
  });

  it("sin sesión responde 401 y otros roles 403", () => {
    expect(error(() => categorias.listar())).toMatchObject({ estado: 401 });
    ingresarComo("cocinero@ambrosia.com");
    expect(error(() => categorias.listar())).toMatchObject({ estado: 403 });
    expect(error(() => categorias.crear({ nombre: "Desayunos", unidad: "g" }))).toMatchObject({
      estado: 403,
    });
  });

  describe("como administrador", () => {
    beforeEach(() => ingresarComo("administrador@ambrosia.com"));

    it("lista las cuatro categorías base", () => {
      expect(categorias.listar()).toEqual([
        { id: "plato", nombre: "Menú", unidad: "g", base: true },
        { id: "carbohidrato", nombre: "Carbohidratos", unidad: "g", base: true },
        { id: "ensalada", nombre: "Ensaladas", unidad: "g", base: true },
        { id: "bebida", nombre: "Bebidas", unidad: "ml", base: true },
      ]);
    });

    it("crea una categoría con id desde el nombre y la deja en la lista", () => {
      expect(categorias.crear({ nombre: "Desayunos", unidad: "g" })).toEqual({
        id: "desayunos",
        nombre: "Desayunos",
        unidad: "g",
        base: false,
      });
      expect(categorias.listar()).toHaveLength(5);
    });

    it("rechaza nombres repetidos con 409 y entradas inválidas con 422", () => {
      expect(error(() => categorias.crear({ nombre: "bebidas", unidad: "ml" }))).toMatchObject({
        estado: 409,
        campos: { nombre: expect.any(String) },
      });
      expect(error(() => categorias.crear({ nombre: "A", unidad: "g" }))).toMatchObject({
        estado: 422,
      });
      expect(error(() => categorias.crear({ nombre: "!!!", unidad: "g" }))).toMatchObject({
        estado: 422,
      });
      expect(
        error(() => categorias.crear({ nombre: "Desayunos", unidad: "kg" as "g" })),
      ).toMatchObject({ estado: 422 });
    });
  });
});

describe("handlerCategoriasPlato · editar y eliminar", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("administrador@ambrosia.com");
  });

  it("renombra una categoría base sin cambiar su id y la sección del menú usa el nuevo nombre", () => {
    expect(categorias.editar("plato", { nombre: "Almuerzos", unidad: "g" })).toEqual({
      id: "plato",
      nombre: "Almuerzos",
      unidad: "g",
      base: true,
    });
    const seccion = servidorMock.menuDelDia.obtener({}).secciones.find(({ id }) => id === "plato");
    expect(seccion?.nombre).toBe("Almuerzos");
  });

  it("no cambia la unidad de una base ni de una categoría con platos", () => {
    expect(
      error(() => categorias.editar("bebida", { nombre: "Bebidas", unidad: "g" })),
    ).toMatchObject({
      estado: 422,
      campos: { unidad: expect.any(String) },
    });
    categorias.crear({ nombre: "Desayunos", unidad: "g" });
    expect(categorias.editar("desayunos", { nombre: "Desayunos", unidad: "ml" }).unidad).toBe("ml");
  });

  it("rechaza nombres repetidos, ids inexistentes y entradas inválidas", () => {
    expect(
      error(() => categorias.editar("plato", { nombre: "Bebidas", unidad: "g" })),
    ).toMatchObject({
      estado: 409,
    });
    expect(
      error(() => categorias.editar("no-existe", { nombre: "Otra", unidad: "g" })),
    ).toMatchObject({
      estado: 404,
    });
    expect(error(() => categorias.editar("plato", { nombre: "A", unidad: "g" }))).toMatchObject({
      estado: 422,
    });
  });

  it("elimina una categoría nueva sin platos y quita su sección del menú", () => {
    categorias.crear({ nombre: "Desayunos", unidad: "g" });
    categorias.eliminar("desayunos");
    expect(categorias.listar().map(({ id }) => id)).not.toContain("desayunos");
    expect(servidorMock.menuDelDia.obtener({}).secciones.map(({ id }) => id)).not.toContain(
      "desayunos",
    );
  });

  it("no elimina categorías base (422) ni con platos (409)", () => {
    expect(error(() => categorias.eliminar("plato"))).toMatchObject({ estado: 422 });
    categorias.crear({ nombre: "Desayunos", unidad: "g" });
    servidorMock.platos.crear({
      nombre: "Pan con palta",
      servicio: "almuerzo",
      categoria: "desayunos",
      precioCentimos: 500,
      proteinaG: 5,
      carbohidratosG: 30,
      grasaG: 10,
    });
    expect(error(() => categorias.eliminar("desayunos"))).toMatchObject({ estado: 409 });
    expect(error(() => categorias.eliminar("no-existe"))).toMatchObject({ estado: 404 });
  });

  it("otros roles reciben 403", () => {
    ingresarComo("cocinero@ambrosia.com");
    expect(error(() => categorias.editar("plato", { nombre: "Otra", unidad: "g" }))).toMatchObject({
      estado: 403,
    });
    expect(error(() => categorias.eliminar("plato"))).toMatchObject({ estado: 403 });
  });
});
