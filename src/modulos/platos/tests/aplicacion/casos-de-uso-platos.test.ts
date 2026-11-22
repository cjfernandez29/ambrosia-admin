import { describe, expect, it } from "vitest";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { crearPlato } from "../../aplicacion/crear-plato";
import { editarPlato } from "../../aplicacion/editar-plato";
import { listarPlatos } from "../../aplicacion/listar-platos";
import { obtenerPlato } from "../../aplicacion/obtener-plato";
import { previsualizarPlato } from "../../aplicacion/previsualizar-plato";
import { crearRepositorioPlatosFake, DATOS_PLATO_VALIDOS } from "../fakes/repositorio-platos-fake";

describe("casos de uso de platos", () => {
  it("listarPlatos y obtenerPlato leen del repositorio", async () => {
    const repositorio = crearRepositorioPlatosFake();
    expect((await listarPlatos(repositorio, { pagina: 1 })).total).toBe(1);
    expect((await obtenerPlato(repositorio, "plato-1")).codigo).toBe("PLA001");
  });

  it("crearPlato valida antes de llamar al repositorio", async () => {
    const repositorio = crearRepositorioPlatosFake();
    await expect(
      crearPlato(repositorio, { ...DATOS_PLATO_VALIDOS, nombre: "" }),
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

  it("previsualizarPlato pide la porción al repositorio", async () => {
    const repositorio = crearRepositorioPlatosFake();
    const previa = await previsualizarPlato(repositorio, {
      kcalCliente: 600,
      kcalBebida: 0,
      componentes: DATOS_PLATO_VALIDOS.componentes,
    });
    expect(previa.porcion.kcalCliente).toBe(600);
    await expect(
      previsualizarPlato(repositorio, { kcalCliente: 10, kcalBebida: 0, componentes: [] }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
  });
});
