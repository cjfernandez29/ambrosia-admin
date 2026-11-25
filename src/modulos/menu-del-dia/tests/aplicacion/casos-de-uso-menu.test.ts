import { describe, expect, it } from "vitest";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { agregarPlatoASeccion } from "../../aplicacion/agregar-plato-a-seccion";
import { cambiarDisponibilidad } from "../../aplicacion/cambiar-disponibilidad";
import { obtenerMenuDelDia } from "../../aplicacion/obtener-menu-del-dia";
import { quitarPlatoDeSeccion } from "../../aplicacion/quitar-plato-de-seccion";
import { contarActivos, estaEnSeccion } from "../../dominio/menu-del-dia";
import {
  crearMenuDePrueba,
  crearRepositorioMenuDelDiaFake,
} from "../fakes/repositorio-menu-del-dia-fake";

describe("casos de uso del menú del día", () => {
  it("obtenerMenuDelDia lee del repositorio", async () => {
    const repositorio = crearRepositorioMenuDelDiaFake();
    expect((await obtenerMenuDelDia(repositorio)).secciones).toHaveLength(4);
  });

  it("agrega, quita y cambia con datos válidos", async () => {
    const repositorio = crearRepositorioMenuDelDiaFake();
    await agregarPlatoASeccion(repositorio, "plato", "plato-3");
    await quitarPlatoDeSeccion(repositorio, "plato", "plato-3");
    await cambiarDisponibilidad(repositorio, "plato", "plato-1", false);
    expect(repositorio.llamadas).toEqual([
      "agregar:plato:plato-3",
      "quitar:plato:plato-3",
      "cambiar:plato:plato-1:false",
    ]);
  });

  it("rechaza sección, id o valor inválidos sin llamar al repositorio", async () => {
    const repositorio = crearRepositorioMenuDelDiaFake();
    await expect(agregarPlatoASeccion(repositorio, "Sección X", "plato-1")).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    await expect(quitarPlatoDeSeccion(repositorio, "plato", "../x")).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    await expect(
      cambiarDisponibilidad(repositorio, "plato", "plato-1", "si"),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.llamadas).toEqual([]);
  });

  it("cuenta los platos activos y detecta los ya agregados", () => {
    const almuerzos = crearMenuDePrueba().secciones[0]!;
    expect(contarActivos(almuerzos)).toBe(1);
    expect(estaEnSeccion(almuerzos, "plato-2")).toBe(true);
    expect(estaEnSeccion(almuerzos, "plato-9")).toBe(false);
  });
});
