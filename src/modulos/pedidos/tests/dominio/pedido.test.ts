import { describe, expect, it } from "vitest";
import {
  ETAPAS_PEDIDO,
  aParametrosFiltro,
  analizarFiltrosPedidos,
  calcularEtapaPedido,
  type EstadoPago,
  type EstadoPedido,
  type TipoEntrega,
} from "../../dominio/pedido";

function pedido(
  estado: EstadoPedido,
  pago: EstadoPago,
  tipoEntrega: TipoEntrega = "delivery",
  listoEnCocinaEn: string | null = null,
) {
  return { estado, tipoEntrega, listoEnCocinaEn, pago: { estado: pago } };
}

describe("calcularEtapaPedido", () => {
  it.each([
    [pedido("recibido", "por_confirmar"), "pago_por_confirmar"],
    [pedido("recibido", "rechazado"), "pago_rechazado"],
    [pedido("recibido", "confirmado"), "por_preparar"],
    [pedido("en_cocina", "confirmado"), "en_cocina"],
    [
      pedido("en_cocina", "confirmado", "delivery", "2026-11-21T13:00:00-05:00"),
      "listo_para_entregar",
    ],
    [pedido("listo_para_recoger", "confirmado", "recojo"), "listo_para_entregar"],
    [pedido("en_camino", "confirmado"), "en_camino"],
    [pedido("entregado", "confirmado"), "entregado"],
  ] as const)("%j → %s", (entrada, etapa) => {
    expect(calcularEtapaPedido(entrada)).toBe(etapa);
  });

  it("cada etapa es alcanzable", () => {
    expect(ETAPAS_PEDIDO).toHaveLength(7);
  });
});

describe("filtros de la URL", () => {
  it("usa los valores por defecto si faltan o son inválidos", () => {
    expect(analizarFiltrosPedidos({})).toEqual({ estado: "todos", q: "", pagina: 1 });
    expect(analizarFiltrosPedidos({ estado: "inventado", q: null, pagina: "abc" })).toEqual({
      estado: "todos",
      q: "",
      pagina: 1,
    });
    expect(analizarFiltrosPedidos({ pagina: "-3" }).pagina).toBe(1);
    expect(analizarFiltrosPedidos({ pagina: "2.5" }).pagina).toBe(1);
  });

  it("acepta valores válidos y recorta la búsqueda", () => {
    expect(
      analizarFiltrosPedidos({ estado: "en_cocina", q: `  ${"a".repeat(100)}  `, pagina: "3" }),
    ).toEqual({ estado: "en_cocina", q: "a".repeat(80), pagina: 3 });
  });

  it("serializa solo lo que no es el valor por defecto", () => {
    expect(aParametrosFiltro({ estado: "todos", q: "", pagina: 1 }).toString()).toBe("");
    expect(aParametrosFiltro({ estado: "por_preparar", q: "ana", pagina: 2 }).toString()).toBe(
      "estado=por_preparar&q=ana&pagina=2",
    );
  });
});
