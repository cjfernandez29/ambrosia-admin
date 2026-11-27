import { describe, expect, it } from "vitest";
import { listarPedidosAsignados } from "../../aplicacion/listar-pedidos-asignados";
import { crearRepositorioPedidosAsignadosFake } from "../fakes/pedidos-asignados-fakes";

describe("listarPedidosAsignados", () => {
  it("pide al repositorio con el filtro recibido y devuelve su respuesta", async () => {
    const repositorio = crearRepositorioPedidosAsignadosFake();
    const resultado = await listarPedidosAsignados(repositorio, {
      repartidorId: "usuario-repartidor-1",
    });
    expect(resultado.pedidos.items.map(({ codigo }) => codigo)).toEqual(["AM-0001"]);
    expect(repositorio.filtros).toEqual([{ repartidorId: "usuario-repartidor-1" }]);
    expect(repositorio.paginas).toEqual([1]);
  });

  it("sin repartidor pide todos", async () => {
    const repositorio = crearRepositorioPedidosAsignadosFake();
    await listarPedidosAsignados(repositorio, { repartidorId: null });
    expect(repositorio.filtros).toEqual([{ repartidorId: null }]);
  });

  it("pide la página indicada y corrige páginas inválidas a la primera", async () => {
    const repositorio = crearRepositorioPedidosAsignadosFake();
    const resultado = await listarPedidosAsignados(repositorio, { repartidorId: null }, 3);
    await listarPedidosAsignados(repositorio, { repartidorId: null }, 0);
    expect(resultado.pedidos.pagina).toBe(3);
    expect(repositorio.paginas).toEqual([3, 1]);
  });
});
