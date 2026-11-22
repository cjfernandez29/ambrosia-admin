import { describe, expect, it } from "vitest";
import { estadosVisibles, porcentajeDelMaximo } from "../../dominio/dashboard";
import { crearResumenDePrueba } from "../fakes/repositorio-dashboard-fake";

describe("porcentajeDelMaximo", () => {
  it("escala cada cantidad respecto al mayor", () => {
    expect(porcentajeDelMaximo(7, [7, 3, 1, 0])).toBe(100);
    expect(porcentajeDelMaximo(3, [7, 3, 1, 0])).toBe(43);
  });

  it("deja una barra mínima visible si hay al menos un pedido", () => {
    expect(porcentajeDelMaximo(1, [100, 1])).toBe(4);
  });

  it("devuelve 0 si no hay pedidos", () => {
    expect(porcentajeDelMaximo(0, [5, 0])).toBe(0);
    expect(porcentajeDelMaximo(0, [0, 0])).toBe(0);
    expect(porcentajeDelMaximo(3, [])).toBe(0);
  });
});

describe("estadosVisibles", () => {
  it("oculta «pago rechazado» cuando no hay ninguno", () => {
    const { porEstado } = crearResumenDePrueba();
    expect(estadosVisibles(porEstado).map(({ estado }) => estado)).toEqual([
      "pago_por_confirmar",
      "entregado",
    ]);
  });

  it("lo muestra cuando hay al menos uno", () => {
    const porEstado = crearResumenDePrueba().porEstado.map((item) =>
      item.estado === "pago_rechazado" ? { ...item, cantidad: 1 } : item,
    );
    expect(estadosVisibles(porEstado)).toHaveLength(3);
  });
});
