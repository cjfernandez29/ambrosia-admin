import type { MenuDelDia } from "../../dominio/menu-del-dia";
import type { RepositorioMenuDelDia } from "../../dominio/repositorio-menu-del-dia";

export function crearMenuDePrueba(): MenuDelDia {
  return {
    dia: "2026-11-21",
    secciones: [
      {
        id: "almuerzos",
        nombre: "Menús - Almuerzos",
        nota: "Nota",
        categoria: "plato",
        platos: [
          { platoId: "plato-1", nombre: "Seco", kcal: 360, precioCentimos: 1790, activo: true },
          { platoId: "plato-2", nombre: "Lomo", kcal: 300, precioCentimos: 2090, activo: false },
        ],
      },
      {
        id: "carbohidratos",
        nombre: "Carbohidratos",
        nota: "",
        categoria: "carbohidrato",
        platos: [],
      },
      { id: "ensaladas", nombre: "Ensaladas", nota: "", categoria: "ensalada", platos: [] },
      { id: "bebidas", nombre: "Bebidas", nota: "", categoria: "bebida", platos: [] },
    ],
  };
}

export interface RepositorioMenuDelDiaFake extends RepositorioMenuDelDia {
  llamadas: string[];
}

export function crearRepositorioMenuDelDiaFake(
  menu: MenuDelDia = crearMenuDePrueba(),
): RepositorioMenuDelDiaFake {
  const fake: RepositorioMenuDelDiaFake = {
    llamadas: [],
    async obtener() {
      fake.llamadas.push("obtener");
      return menu;
    },
    async agregarPlato(seccion, platoId) {
      fake.llamadas.push(`agregar:${seccion}:${platoId}`);
      return menu;
    },
    async quitarPlato(seccion, platoId) {
      fake.llamadas.push(`quitar:${seccion}:${platoId}`);
      return menu;
    },
    async cambiarDisponibilidad(seccion, platoId, activo) {
      fake.llamadas.push(`cambiar:${seccion}:${platoId}:${activo}`);
      return menu;
    },
  };
  return fake;
}
