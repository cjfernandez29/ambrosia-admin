import type { CategoriaPlatoDto } from "@/api";

// TODO: reemplazar por GET /admin/categorias-plato del backend (specs-backend/admin/BACKEND.md §5).
export const CATEGORIAS_PLATO_DEMO: readonly CategoriaPlatoDto[] = Object.freeze([
  { id: "plato", nombre: "Menú", unidad: "g", base: true },
  { id: "carbohidrato", nombre: "Carbohidratos", unidad: "g", base: true },
  { id: "ensalada", nombre: "Ensaladas", unidad: "g", base: true },
  { id: "bebida", nombre: "Bebidas", unidad: "ml", base: true },
]);
