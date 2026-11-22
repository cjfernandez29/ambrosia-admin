import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import {
  ErrorAplicacion,
  ErrorConflicto,
  ErrorNoEncontrado,
  ErrorSinPermiso,
} from "@/shared/infraestructura/errors";
import { crearRepositorioPedidos } from "../../infraestructura/fabrica-repositorio-pedidos";
import {
  aContadoresPorEtapa,
  aPaginaPedidos,
  aPedidoAdmin,
} from "../../infraestructura/mappers/mapeador-pedido";
import { crearRepositorioPedidosMock } from "../../infraestructura/mocks/repositorio-pedidos-mock";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("repositorio de pedidos (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("administrador@ambrosia.com");
  });

  it("lista con filtro por etapa y búsqueda", async () => {
    const repositorio = crearRepositorioPedidosMock(0);
    expect((await repositorio.listar({ estado: "todos", q: "", pagina: 1 })).total).toBe(14);
    expect((await repositorio.listar({ estado: "por_preparar", q: "", pagina: 1 })).total).toBe(2);
    expect((await repositorio.listar({ estado: "todos", q: "am-0413", pagina: 1 })).total).toBe(1);
  });

  it("obtiene el detalle y los contadores", async () => {
    const repositorio = crearRepositorioPedidosMock(0);
    expect((await repositorio.obtener("pedido-am-0421")).cliente.nombre).toBe("Carlos Ramírez");
    expect((await repositorio.contadoresPorEtapa()).total).toBe(14);
  });

  it("cambia el estado y traduce los errores", async () => {
    const repositorio = crearRepositorioPedidosMock(0);
    expect((await repositorio.cambiarEstado("pedido-am-0419", "en_cocina")).estado).toBe(
      "en_cocina",
    );
    await expect(repositorio.cambiarEstado("pedido-am-0419", "entregado")).rejects.toBeInstanceOf(
      ErrorConflicto,
    );
    await expect(repositorio.obtener("no-existe")).rejects.toBeInstanceOf(ErrorNoEncontrado);
    ingresarComo("cocinero@ambrosia.com");
    await expect(repositorio.listar({ estado: "todos", q: "", pagina: 1 })).rejects.toBeInstanceOf(
      ErrorSinPermiso,
    );
  });

  it("la fábrica entrega el adaptador mock", async () => {
    expect((await crearRepositorioPedidos().contadoresPorEtapa()).total).toBe(14);
  });
});

describe("mapeadores de pedidos", () => {
  it.each([aPedidoAdmin, aPaginaPedidos, aContadoresPorEtapa])(
    "rechazan datos inválidos",
    (mapeador) => {
      expect(() => mapeador({ basura: true })).toThrow(ErrorAplicacion);
    },
  );
});
