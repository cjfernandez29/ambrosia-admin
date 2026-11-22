import { describe, expect, it } from "vitest";
import { obtenerContadores } from "../../aplicacion/obtener-contadores";
import { obtenerResumenDia } from "../../aplicacion/obtener-resumen-dia";
import { crearRepositorioDashboardFake } from "../fakes/repositorio-dashboard-fake";

describe("casos de uso del dashboard", () => {
  it("obtiene el resumen del día y los contadores del repositorio", async () => {
    const repositorio = crearRepositorioDashboardFake({ porPreparar: 4 });
    expect((await obtenerResumenDia(repositorio)).pedidos).toBe(4);
    expect(await obtenerContadores(repositorio)).toEqual({ porPreparar: 4 });
    expect(repositorio.llamadas).toEqual(["resumen", "contadores"]);
  });
});
