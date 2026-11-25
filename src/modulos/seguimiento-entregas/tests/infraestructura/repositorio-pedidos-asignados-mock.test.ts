import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { ErrorAplicacion, ErrorSinPermiso } from "@/shared/infraestructura/errors";
import { crearRepositorioPedidosAsignados } from "../../infraestructura/fabrica-repositorio-pedidos-asignados";
import {
  CODIGO_RESPUESTA_INVALIDA,
  aPedidosAsignados,
} from "../../infraestructura/mappers/mapeador-pedidos-asignados";
import { crearRepositorioPedidosAsignadosMock } from "../../infraestructura/mocks/repositorio-pedidos-asignados-mock";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("repositorio de pedidos asignados (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
  });

  it("el administrador lista todos y filtra por repartidor", async () => {
    ingresarComo("administrador@ambrosia.com");
    const repositorio = crearRepositorioPedidosAsignadosMock(0);
    const todos = await repositorio.listar({ repartidorId: null });
    expect(todos.pedidos.length).toBeGreaterThan(0);
    const dePedro = await repositorio.listar({ repartidorId: "usuario-repartidor-1" });
    expect(dePedro.pedidos.length).toBeGreaterThan(0);
    expect(
      dePedro.pedidos.every(({ repartidor }) => repartidor.id === "usuario-repartidor-1"),
    ).toBe(true);
  });

  it("el repartidor recibe un error de dominio sin permiso", async () => {
    ingresarComo("repartidor1@ambrosia.com");
    await expect(
      crearRepositorioPedidosAsignadosMock(0).listar({ repartidorId: null }),
    ).rejects.toBeInstanceOf(ErrorSinPermiso);
  });

  it("la fábrica devuelve el adaptador mock", () => {
    expect(typeof crearRepositorioPedidosAsignados().listar).toBe("function");
  });

  it("el mapeador rechaza respuestas inválidas", () => {
    expect(() => aPedidosAsignados({ dia: "hoy" })).toThrow(ErrorAplicacion);
    try {
      aPedidosAsignados(null);
    } catch (error) {
      expect((error as ErrorAplicacion).codigo).toBe(CODIGO_RESPUESTA_INVALIDA);
    }
  });
});
