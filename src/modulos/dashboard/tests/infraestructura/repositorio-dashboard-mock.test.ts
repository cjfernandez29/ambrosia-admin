import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { ErrorAplicacion, ErrorSinPermiso } from "@/shared/infraestructura/errors";
import { crearRepositorioDashboard } from "../../infraestructura/fabrica-repositorio-dashboard";
import { aContadores, aResumenDia } from "../../infraestructura/mappers/mapeador-dashboard";
import { crearRepositorioDashboardMock } from "../../infraestructura/mocks/repositorio-dashboard-mock";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("repositorio del dashboard (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
  });

  it("el administrador obtiene resumen y contadores", async () => {
    ingresarComo("administrador@ambrosia.com");
    const repositorio = crearRepositorioDashboardMock(0);
    expect((await repositorio.resumen()).pedidos).toBe(14);
    expect(await repositorio.contadores()).toEqual({
      pagosPorConfirmar: 3,
      porPreparar: 2,
      listos: 2,
    });
  });

  it("el cocinero solo recibe sus contadores y no el resumen", async () => {
    ingresarComo("cocinero@ambrosia.com");
    const repositorio = crearRepositorioDashboardMock(0);
    expect(await repositorio.contadores()).toEqual({ porPreparar: 2 });
    await expect(repositorio.resumen()).rejects.toBeInstanceOf(ErrorSinPermiso);
  });

  it("la fábrica entrega el adaptador mock", async () => {
    ingresarComo("repartidor1@ambrosia.com");
    expect(await crearRepositorioDashboard().contadores()).toEqual({});
  });

  it("los mapeadores rechazan datos inválidos", () => {
    expect(() => aResumenDia({ basura: true })).toThrow(ErrorAplicacion);
    expect(() => aContadores({ listos: -1 })).toThrow(ErrorAplicacion);
  });
});
