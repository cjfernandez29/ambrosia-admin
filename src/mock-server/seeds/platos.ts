import type { GuardarPlatoDto } from "@/api";

export interface PlatoSemilla {
  id: string;
  codigo: string;
  plato: GuardarPlatoDto;
}

function plato(
  nombre: string,
  categoria: string,
  precioCentimos: number,
  proteinaG: number,
  carbohidratosG: number,
  grasaG: number,
  porcionFija: number | null = null,
): GuardarPlatoDto {
  return {
    nombre,
    servicio: "almuerzo",
    categoria,
    precioCentimos,
    porcionFija,
    proteinaG,
    carbohidratosG,
    grasaG,
  };
}

// TODO: reemplazar por GET /admin/platos del backend (specs-backend/admin/BACKEND.md §5); el catálogo real lo mantiene la nutricionista.
export const PLATOS_DEMO: readonly PlatoSemilla[] = Object.freeze([
  {
    id: "plato-seco-de-pollo",
    codigo: "PLA001",
    plato: plato("Seco de pollo", "plato", 690, 15.4, 8, 4.9),
  },
  {
    id: "plato-lomo-saltado",
    codigo: "PLA002",
    plato: plato("Lomo saltado", "plato", 720, 11.6, 7.4, 3.3),
  },
  {
    id: "plato-pescado-a-la-plancha",
    codigo: "PLA003",
    plato: plato("Pescado a la plancha", "plato", 870, 15, 2.1, 2),
  },
  {
    id: "plato-estofado-de-pollo",
    codigo: "PLA004",
    plato: plato("Estofado de pollo", "plato", 660, 13.4, 8.5, 4),
  },
  {
    id: "plato-crema-de-zapallo",
    codigo: "PLA005",
    plato: plato("Crema de zapallo", "plato", 520, 1, 8, 1),
  },
  {
    id: "plato-arroz-blanco",
    codigo: "PLA006",
    plato: plato("Arroz blanco", "carbohidrato", 400, 3, 28, 0),
  },
  {
    id: "plato-camote-sancochado",
    codigo: "PLA007",
    plato: plato("Camote sancochado", "carbohidrato", 420, 2, 20, 0),
  },
  {
    id: "plato-quinua",
    codigo: "PLA008",
    plato: plato("Quinua cocida", "carbohidrato", 600, 4, 21, 2),
  },
  {
    id: "plato-ensalada-mediana",
    codigo: "PLA009",
    plato: plato("Ensalada mediana", "ensalada", 300, 1, 3.3, 0, 150),
  },
  {
    id: "plato-ensalada-grande",
    codigo: "PLA010",
    plato: plato("Ensalada grande", "ensalada", 500, 1, 3.3, 0, 300),
  },
  {
    id: "plato-chicha-morada",
    codigo: "PLA011",
    plato: plato("Chicha morada con stevia", "bebida", 160, 0, 3, 0),
  },
  {
    id: "plato-limonada",
    codigo: "PLA012",
    plato: plato("Limonada con stevia", "bebida", 140, 0, 2, 0),
  },
  {
    id: "plato-maracuya",
    codigo: "PLA013",
    plato: plato("Maracuyá natural", "bebida", 160, 1, 11, 0),
  },
]);
