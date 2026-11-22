import type { SeccionMenuIdDto } from "@/api";

export interface EntradaMenuSemilla {
  platoId: string;
  activo: boolean;
}

// TODO: reemplazar por GET /admin/menu-del-dia del backend (BACKEND.md §6); el menú real lo arma la nutricionista cada día.
export const MENU_DEL_DIA_DEMO: Readonly<Record<SeccionMenuIdDto, EntradaMenuSemilla[]>> =
  Object.freeze({
    almuerzos: [
      { platoId: "plato-seco-de-pollo", activo: true },
      { platoId: "plato-lomo-saltado", activo: true },
      { platoId: "plato-pescado-a-la-plancha", activo: false },
      { platoId: "plato-estofado-de-pollo", activo: true },
    ],
    carbohidratos: [
      { platoId: "plato-arroz-blanco", activo: true },
      { platoId: "plato-camote-sancochado", activo: true },
      { platoId: "plato-quinua", activo: true },
    ],
    ensaladas: [
      { platoId: "plato-ensalada-cesar-de-pollo", activo: true },
      { platoId: "plato-ensalada-fresca", activo: true },
    ],
    bebidas: [
      { platoId: "plato-chicha-morada", activo: true },
      { platoId: "plato-limonada", activo: true },
      { platoId: "plato-maracuya", activo: true },
    ],
  });
