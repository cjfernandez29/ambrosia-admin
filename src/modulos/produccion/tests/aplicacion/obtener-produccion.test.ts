import { describe, expect, it } from "vitest";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { obtenerProduccion } from "../../aplicacion/obtener-produccion";
import { porcentajePreparado } from "../../dominio/produccion";
import {
  crearProduccionDePrueba,
  crearRepositorioProduccionFake,
} from "../fakes/repositorio-produccion-fake";

describe("obtenerProduccion", () => {
  it("pide la producción con el filtro validado", async () => {
    const repositorio = crearRepositorioProduccionFake();
    const produccion = await obtenerProduccion(repositorio, { plato: "Seco de pollo", pagina: 2 });
    expect(produccion.porcionesAPreparar).toBe(4);
    await obtenerProduccion(repositorio, { plato: null, pagina: 1 });
    expect(repositorio.llamadas).toEqual(["obtener:Seco de pollo:2", "obtener:todos:1"]);
  });

  it("rechaza filtros inválidos sin llamar al repositorio", async () => {
    const repositorio = crearRepositorioProduccionFake();
    await expect(obtenerProduccion(repositorio, { plato: "", pagina: 1 })).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    await expect(obtenerProduccion(repositorio, { plato: null, pagina: 0 })).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    expect(repositorio.llamadas).toEqual([]);
  });

  it("calcula el porcentaje preparado", () => {
    expect(porcentajePreparado(crearProduccionDePrueba())).toBe(25);
    expect(
      porcentajePreparado(
        crearProduccionDePrueba({ porcionesAPreparar: 0, porcionesPreparadas: 0 }),
      ),
    ).toBe(0);
  });
});
