import { describe, expect, it } from "vitest";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { cambiarEstadoPedido } from "../../aplicacion/cambiar-estado-pedido";
import { listarPedidos } from "../../aplicacion/listar-pedidos";
import { obtenerContadoresPorEtapa } from "../../aplicacion/obtener-contadores-por-etapa";
import { obtenerPedido } from "../../aplicacion/obtener-pedido";
import { ErrorTransicionInvalida } from "../../dominio/error-transicion";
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

  describe("cambiarEstadoPedido", () => {
    it("cambia el estado si la transición es válida", async () => {
      const repositorio = crearRepositorioPedidosFake();
      const actualizado = await cambiarEstadoPedido(
        repositorio,
        crearPedidoDePrueba(),
        "en_cocina",
      );
      expect(actualizado.estado).toBe("en_cocina");
      expect(repositorio.llamadas).toEqual(["cambiar:pedido-1:en_cocina"]);
    });

    it("no permite saltar estados ni avanzar con el pago sin confirmar", async () => {
      const repositorio = crearRepositorioPedidosFake();
      await expect(
        cambiarEstadoPedido(repositorio, crearPedidoDePrueba(), "entregado"),
      ).rejects.toBeInstanceOf(ErrorTransicionInvalida);
      const sinConfirmar = crearPedidoDePrueba({
        pago: { ...crearPedidoDePrueba().pago, estado: "por_confirmar" },
      });
      await expect(
        cambiarEstadoPedido(repositorio, sinConfirmar, "en_cocina"),
      ).rejects.toBeInstanceOf(ErrorTransicionInvalida);
      expect(repositorio.llamadas).toEqual([]);
    });

    it("rechaza un estado inexistente", async () => {
      const repositorio = crearRepositorioPedidosFake();
      await expect(
        cambiarEstadoPedido(repositorio, crearPedidoDePrueba(), "volando"),
      ).rejects.toBeInstanceOf(ErrorValidacion);
    });
  });
});
