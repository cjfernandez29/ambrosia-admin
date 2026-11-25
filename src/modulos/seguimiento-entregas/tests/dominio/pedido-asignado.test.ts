import { describe, expect, it } from "vitest";
import {
  aParametrosFiltroAsignados,
  analizarFiltroPedidosAsignados,
} from "../../dominio/pedido-asignado";

describe("filtro de pedidos asignados", () => {
  it.each([
    [undefined, null],
    [null, null],
    ["", null],
    ["todos", null],
    ["usuario-repartidor-1", "usuario-repartidor-1"],
    ["../otro", null],
    ["NO VALIDO", null],
  ])("repartidor=%s → %s", (repartidor, esperado) => {
    expect(analizarFiltroPedidosAsignados({ repartidor })).toEqual({ repartidorId: esperado });
  });

  it("solo escribe el repartidor en la URL cuando hay uno elegido", () => {
    expect(aParametrosFiltroAsignados({ repartidorId: null }).toString()).toBe("");
    expect(aParametrosFiltroAsignados({ repartidorId: "usuario-repartidor-2" }).toString()).toBe(
      "repartidor=usuario-repartidor-2",
    );
  });
});
