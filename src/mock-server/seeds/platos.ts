import type { GuardarPlatoDto } from "@/api";

export interface PlatoSemilla {
  id: string;
  codigo: string;
  plato: GuardarPlatoDto;
}

function componente(
  nombre: string,
  gramos: number,
  kcalPor100g: number,
  proteinaPor100g: number,
  carbohidratosPor100g: number,
  grasaPor100g: number,
) {
  return { nombre, gramos, kcalPor100g, proteinaPor100g, carbohidratosPor100g, grasaPor100g };
}

// TODO: reemplazar por GET /admin/platos del backend (BACKEND.md §5); el catálogo real lo mantiene la nutricionista.
export const PLATOS_DEMO: readonly PlatoSemilla[] = Object.freeze([
  {
    id: "plato-seco-de-pollo",
    codigo: "PLA001",
    plato: {
      nombre: "Seco de pollo",
      categoria: "plato",
      precioCentimos: 1790,
      ingredientes: ["Pollo", "Culantro", "Ají amarillo", "Frejol canario"],
      alergenos: [],
      componentes: [
        componente("Pollo", 120, 190, 27, 0, 9),
        componente("Salsa de culantro", 60, 60, 2, 8, 2),
        componente("Frejol canario", 80, 120, 8, 20, 1),
      ],
      intercambios: [{ de: "Frejol canario", a: "Lentejas" }],
    },
  },
  {
    id: "plato-lomo-saltado",
    codigo: "PLA002",
    plato: {
      nombre: "Lomo saltado",
      categoria: "plato",
      precioCentimos: 2090,
      ingredientes: ["Lomo de res", "Cebolla", "Tomate", "Salsa de soya"],
      alergenos: ["Soya"],
      componentes: [
        componente("Lomo de res", 120, 180, 26, 0, 8),
        componente("Cebolla y tomate", 90, 30, 1, 6, 0),
        componente("Papa", 80, 87, 2, 20, 0),
      ],
      intercambios: [],
    },
  },
  {
    id: "plato-pescado-a-la-plancha",
    codigo: "PLA003",
    plato: {
      nombre: "Pescado a la plancha",
      categoria: "plato",
      precioCentimos: 1990,
      ingredientes: ["Filete de pescado", "Limón", "Verduras"],
      alergenos: ["Pescado"],
      componentes: [
        componente("Filete de pescado", 150, 120, 22, 0, 3),
        componente("Verduras salteadas", 80, 35, 2, 6, 0),
      ],
      intercambios: [],
    },
  },
  {
    id: "plato-estofado-de-pollo",
    codigo: "PLA004",
    plato: {
      nombre: "Estofado de pollo",
      categoria: "plato",
      precioCentimos: 1790,
      ingredientes: ["Pollo", "Zanahoria", "Arveja", "Papa"],
      alergenos: [],
      componentes: [
        componente("Pollo", 120, 190, 27, 0, 9),
        componente("Zanahoria y arveja", 70, 55, 3, 10, 0),
        componente("Papa", 80, 87, 2, 20, 0),
      ],
      intercambios: [],
    },
  },
  {
    id: "plato-crema-de-zapallo",
    codigo: "PLA005",
    plato: {
      nombre: "Crema de zapallo",
      categoria: "plato",
      precioCentimos: 1290,
      ingredientes: ["Zapallo", "Cebolla", "Leche"],
      alergenos: ["Lácteos"],
      componentes: [componente("Crema de zapallo", 250, 45, 1, 8, 1)],
      intercambios: [],
    },
  },
  {
    id: "plato-arroz-blanco",
    codigo: "PLA006",
    plato: {
      nombre: "Arroz blanco",
      categoria: "carbohidrato",
      precioCentimos: 400,
      ingredientes: ["Arroz"],
      alergenos: [],
      componentes: [componente("Arroz blanco", 100, 130, 3, 28, 0)],
      intercambios: [],
    },
  },
  {
    id: "plato-camote-sancochado",
    codigo: "PLA007",
    plato: {
      nombre: "Camote sancochado",
      categoria: "carbohidrato",
      precioCentimos: 500,
      ingredientes: ["Camote"],
      alergenos: [],
      componentes: [componente("Camote", 120, 86, 2, 20, 0)],
      intercambios: [],
    },
  },
  {
    id: "plato-quinua",
    codigo: "PLA008",
    plato: {
      nombre: "Quinua cocida",
      categoria: "carbohidrato",
      precioCentimos: 600,
      ingredientes: ["Quinua"],
      alergenos: [],
      componentes: [componente("Quinua", 100, 120, 4, 21, 2)],
      intercambios: [],
    },
  },
  {
    id: "plato-ensalada-cesar-de-pollo",
    codigo: "PLA009",
    plato: {
      nombre: "César de pollo",
      categoria: "ensalada",
      precioCentimos: 1490,
      ingredientes: ["Lechuga", "Pollo", "Queso parmesano", "Crutones"],
      alergenos: ["Lácteos", "Huevo", "Gluten"],
      componentes: [
        componente("Lechuga", 80, 17, 1, 3, 0),
        componente("Pollo", 80, 165, 25, 0, 7),
        componente("Aderezo césar", 20, 300, 2, 3, 30),
      ],
      intercambios: [],
    },
  },
  {
    id: "plato-ensalada-fresca",
    codigo: "PLA010",
    plato: {
      nombre: "Ensalada fresca",
      categoria: "ensalada",
      precioCentimos: 990,
      ingredientes: ["Lechuga", "Tomate", "Pepino"],
      alergenos: [],
      componentes: [
        componente("Lechuga", 70, 17, 1, 3, 0),
        componente("Tomate", 60, 18, 1, 4, 0),
        componente("Pepino", 50, 15, 1, 3, 0),
      ],
      intercambios: [],
    },
  },
  {
    id: "plato-chicha-morada",
    codigo: "PLA011",
    plato: {
      nombre: "Chicha morada con stevia",
      categoria: "bebida",
      precioCentimos: 400,
      ingredientes: ["Maíz morado", "Piña", "Stevia"],
      alergenos: [],
      componentes: [componente("Chicha morada", 250, 12, 0, 3, 0)],
      intercambios: [],
    },
  },
  {
    id: "plato-limonada",
    codigo: "PLA012",
    plato: {
      nombre: "Limonada con stevia",
      categoria: "bebida",
      precioCentimos: 350,
      ingredientes: ["Limón", "Stevia"],
      alergenos: [],
      componentes: [componente("Limonada", 250, 8, 0, 2, 0)],
      intercambios: [],
    },
  },
  {
    id: "plato-maracuya",
    codigo: "PLA013",
    plato: {
      nombre: "Maracuyá natural",
      categoria: "bebida",
      precioCentimos: 400,
      ingredientes: ["Maracuyá"],
      alergenos: [],
      componentes: [componente("Maracuyá", 250, 45, 1, 11, 0)],
      intercambios: [],
    },
  },
]);
