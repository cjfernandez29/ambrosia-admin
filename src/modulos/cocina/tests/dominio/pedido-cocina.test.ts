import { describe, expect, it } from "vitest";
import {
  accionSiguiente,
  agruparPorEtapa,
  filtrarPorFranja,
  franjasDe,
} from "../../dominio/pedido-cocina";
import { crearPedidoCocinaDePrueba } from "../fakes/cocina-fakes";

describe("dominio de cocina", () => {
  it("la acción siguiente depende de la etapa", () => {
    expect(accionSiguiente("por_preparar")).toBe("empezar");
    expect(accionSiguiente("en_cocina")).toBe("listo");
    expect(accionSiguiente("listo_para_entregar")).toBeNull();
  });

  it("agrupa los pedidos por etapa", () => {
    const grupos = agruparPorEtapa([
      crearPedidoCocinaDePrueba({ id: "a", etapa: "por_preparar" }),
      crearPedidoCocinaDePrueba({ id: "b", etapa: "listo_para_entregar" }),
      crearPedidoCocinaDePrueba({ id: "c", etapa: "por_preparar" }),
    ]);
    expect(grupos.por_preparar.map(({ id }) => id)).toEqual(["a", "c"]);
    expect(grupos.en_cocina).toEqual([]);
    expect(grupos.listo_para_entregar).toHaveLength(1);
  });

  it("ordena las franjas: Inmediata primero y luego por hora (la tarde cuenta como PM)", () => {
    const pedidos = [
      "1:30 – 2:00",
      "12:30 – 1:00",
      "Inmediata",
      "1:00 – 1:30",
      "12:00 – 12:30",
      "12:00 – 12:30",
    ].map((franja, indice) => crearPedidoCocinaDePrueba({ id: `p${indice}`, franja }));
    expect(franjasDe(pedidos)).toEqual([
      "Inmediata",
      "12:00 – 12:30",
      "12:30 – 1:00",
      "1:00 – 1:30",
      "1:30 – 2:00",
    ]);
  });

  it("una franja sin hora va al final y filtrar por null devuelve todo", () => {
    const pedidos = [
      crearPedidoCocinaDePrueba({ id: "a", franja: "Otra" }),
      crearPedidoCocinaDePrueba({ id: "b", franja: "12:00 – 12:30" }),
    ];
    expect(franjasDe(pedidos)).toEqual(["12:00 – 12:30", "Otra"]);
    expect(filtrarPorFranja(pedidos, null)).toHaveLength(2);
    expect(filtrarPorFranja(pedidos, "Otra").map(({ id }) => id)).toEqual(["a"]);
  });
});
