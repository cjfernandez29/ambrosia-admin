import { describe, expect, it } from "vitest";
import { conDisponibilidad, type MenuDelDia } from "../../dominio/menu-del-dia";

const menu: MenuDelDia = {
  dia: "2026-11-26",
  secciones: [
    {
      id: "plato",
      nombre: "Menú",
      nota: "",
      categoria: "plato",
      unidad: "g",
      platos: [
        {
          platoId: "seco",
          nombre: "Seco de pollo",
          kcal: 150,
          precioCentimos: 1200,
          porcionFija: null,
          activo: true,
        },
        {
          platoId: "lomo",
          nombre: "Lomo saltado",
          kcal: 180,
          precioCentimos: 1500,
          porcionFija: null,
          activo: true,
        },
      ],
    },
  ],
};

describe("conDisponibilidad", () => {
  it("cambia solo el plato indicado y no muta el menú original", () => {
    const nuevo = conDisponibilidad(menu, "plato", "seco", false);
    expect(nuevo.secciones[0]?.platos.map((plato) => plato.activo)).toEqual([false, true]);
    expect(menu.secciones[0]?.platos[0]?.activo).toBe(true);
  });

  it("deja igual una sección que no coincide", () => {
    const nuevo = conDisponibilidad(menu, "bebidas", "seco", false);
    expect(nuevo.secciones).toEqual(menu.secciones);
  });
});
