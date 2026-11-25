import { describe, expect, it } from "vitest";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { crearCategoriaPlato } from "../../aplicacion/crear-categoria-plato";
import { crearPlato } from "../../aplicacion/crear-plato";
import { editarCategoriaPlato } from "../../aplicacion/editar-categoria-plato";
import { editarPlato } from "../../aplicacion/editar-plato";
import { eliminarCategoriaPlato } from "../../aplicacion/eliminar-categoria-plato";
import { eliminarPlato } from "../../aplicacion/eliminar-plato";
import { listarCategoriasPlato } from "../../aplicacion/listar-categorias-plato";
import { listarPlatos } from "../../aplicacion/listar-platos";
import { obtenerPlato } from "../../aplicacion/obtener-plato";
import { obtenerSiguienteCodigo } from "../../aplicacion/obtener-siguiente-codigo";
import {
  crearRepositorioCategoriasPlatoFake,
  crearRepositorioPlatosFake,
  DATOS_PLATO_VALIDOS,
} from "../fakes/repositorio-platos-fake";

describe("casos de uso de platos", () => {
  it("listarPlatos y obtenerPlato leen del repositorio", async () => {
    const repositorio = crearRepositorioPlatosFake();
    expect((await listarPlatos(repositorio, { pagina: 1 })).total).toBe(1);
    expect((await obtenerPlato(repositorio, "plato-1")).codigo).toBe("PLA001");
  });

  it("obtenerSiguienteCodigo pide el código al repositorio", async () => {
    const repositorio = crearRepositorioPlatosFake();
    expect(await obtenerSiguienteCodigo(repositorio)).toBe("PLA099");
    expect(repositorio.llamadas).toEqual(["siguienteCodigo"]);
  });

  it("crearPlato valida antes de llamar al repositorio", async () => {
    const repositorio = crearRepositorioPlatosFake();
    await expect(
      crearPlato(repositorio, { ...DATOS_PLATO_VALIDOS, nombre: "" }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    await expect(
      crearPlato(repositorio, { ...DATOS_PLATO_VALIDOS, proteinaG: 60, carbohidratosG: 50 }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.llamadas).toEqual([]);
    const creado = await crearPlato(repositorio, DATOS_PLATO_VALIDOS);
    expect(creado.nombre).toBe("Ají de gallina");
    expect(repositorio.llamadas).toEqual(["crear"]);
  });

  it("editarPlato valida y conserva el id", async () => {
    const repositorio = crearRepositorioPlatosFake();
    await expect(
      editarPlato(repositorio, "plato-1", { precioCentimos: -1 }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    expect((await editarPlato(repositorio, "plato-1", DATOS_PLATO_VALIDOS)).id).toBe("plato-1");
  });
});

describe("casos de uso de categorías", () => {
  it("listarCategoriasPlato devuelve las categorías del repositorio", async () => {
    const repositorio = crearRepositorioCategoriasPlatoFake();
    const categorias = await listarCategoriasPlato(repositorio);
    expect(categorias.map(({ id }) => id)).toEqual(["plato", "carbohidrato", "ensalada", "bebida"]);
  });

  it("crearCategoriaPlato valida nombre y unidad antes de crear", async () => {
    const repositorio = crearRepositorioCategoriasPlatoFake();
    await expect(
      crearCategoriaPlato(repositorio, { nombre: "D", unidad: "g" }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    await expect(
      crearCategoriaPlato(repositorio, { nombre: "Desayunos", unidad: "kg" }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.llamadas).toEqual([]);
    const creada = await crearCategoriaPlato(repositorio, { nombre: "Desayunos", unidad: "g" });
    expect(creada).toMatchObject({ nombre: "Desayunos", unidad: "g", base: false });
  });
});

describe("casos de uso para eliminar y editar", () => {
  it("eliminarPlato valida el id antes de llamar al repositorio", async () => {
    const repositorio = crearRepositorioPlatosFake();
    await expect(eliminarPlato(repositorio, "ID INVÁLIDO")).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.llamadas).toEqual([]);
    await eliminarPlato(repositorio, "plato-1");
    expect(repositorio.llamadas).toEqual(["eliminar"]);
    expect(repositorio.platos).toHaveLength(0);
  });

  it("editarCategoriaPlato valida id y datos", async () => {
    const repositorio = crearRepositorioCategoriasPlatoFake();
    await expect(
      editarCategoriaPlato(repositorio, "plato", { nombre: "", unidad: "g" }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    await expect(
      editarCategoriaPlato(repositorio, "NO VALIDO", { nombre: "Almuerzos", unidad: "g" }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.llamadas).toEqual([]);
    const editada = await editarCategoriaPlato(repositorio, "plato", {
      nombre: "Almuerzos",
      unidad: "g",
    });
    expect(editada).toMatchObject({ id: "plato", nombre: "Almuerzos" });
  });

  it("eliminarCategoriaPlato valida el id", async () => {
    const repositorio = crearRepositorioCategoriasPlatoFake();
    await expect(eliminarCategoriaPlato(repositorio, "")).rejects.toBeInstanceOf(ErrorValidacion);
    await eliminarCategoriaPlato(repositorio, "bebida");
    expect(repositorio.categorias.map(({ id }) => id)).not.toContain("bebida");
  });
});
