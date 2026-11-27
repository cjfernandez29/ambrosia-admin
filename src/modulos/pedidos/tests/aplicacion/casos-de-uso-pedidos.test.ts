import { describe, expect, it } from "vitest";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { listarPedidos } from "../../aplicacion/listar-pedidos";
import { obtenerContadoresPorEtapa } from "../../aplicacion/obtener-contadores-por-etapa";
import { obtenerPedido } from "../../aplicacion/obtener-pedido";
import {
  crearPedidoDePrueba,
  crearRepositorioPedidosFake,
} from "../fakes/repositorio-pedidos-fake";

describe("casos de uso de pedidos", () => {
  it("listarPedidos recorta la búsqueda", async () => {
    const repositorio = crearRepositorioPedidosFake();
    await listarPedidos(repositorio, { estado: "todos", q: "  ana ", pagina: 2 });
    expect(repositorio.llamadas).toEqual(["listar:todos:ana:2"]);
  });

  it("obtenerPedido valida el id", async () => {
    const repositorio = crearRepositorioPedidosFake();
    expect((await obtenerPedido(repositorio, "pedido-1")).codigo).toBe("AM-0001");
    await expect(obtenerPedido(repositorio, "../x")).rejects.toBeInstanceOf(ErrorValidacion);
  });

  it("obtenerContadoresPorEtapa lee del repositorio", async () => {
    const repositorio = crearRepositorioPedidosFake();
    expect((await obtenerContadoresPorEtapa(repositorio)).total).toBe(1);
  });
});
