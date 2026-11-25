import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { ErrorAplicacion, ErrorSinPermiso } from "@/shared/infraestructura/errors";
import { crearRepositorioProduccion } from "../../infraestructura/fabrica-repositorio-produccion";
import { aProduccionDelDia } from "../../infraestructura/mappers/mapeador-produccion";
import { crearRepositorioProduccionMock } from "../../infraestructura/mocks/repositorio-produccion-mock";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("repositorio de producción (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("cocinero@ambrosia.com");
  });

  it("obtiene la producción con y sin filtro", async () => {
    const repositorio = crearRepositorioProduccionMock(0);
    expect((await repositorio.obtener({ tipo: null, pagina: 1 })).porcionesAPreparar).toBe(10);
    const filtrada = await repositorio.obtener({ tipo: "plato", pagina: 1 });
    expect(filtrada.componentes.items.every(({ tipo }) => tipo === "plato")).toBe(true);
    expect(filtrada.componentes.tamano).toBe(10);
  });

  it("traduce el 403", async () => {
    ingresarComo("repartidor1@ambrosia.com");
    await expect(
      crearRepositorioProduccionMock(0).obtener({ tipo: null, pagina: 1 }),
    ).rejects.toBeInstanceOf(ErrorSinPermiso);
  });

  it("la fábrica entrega el adaptador mock", async () => {
    expect((await crearRepositorioProduccion().obtener({ tipo: null, pagina: 1 })).dia).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    );
  });

  it("el mapeador rechaza datos inválidos", () => {
    expect(() => aProduccionDelDia({ basura: true })).toThrow(ErrorAplicacion);
  });
});
