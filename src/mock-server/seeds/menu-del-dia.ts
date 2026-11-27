export interface EntradaMenuSemilla {
  platoId: string;
  activo: boolean;
}

// TODO: reemplazar por GET /admin/menu-del-dia del backend (specs-backend/admin/BACKEND.md §6); el menú real lo arma la nutricionista cada día.
export const MENU_DEL_DIA_DEMO: Readonly<Record<string, EntradaMenuSemilla[]>> = Object.freeze({
  plato: [
    { platoId: "plato-seco-de-pollo", activo: true },
    { platoId: "plato-lomo-saltado", activo: true },
    { platoId: "plato-pescado-a-la-plancha", activo: false },
    { platoId: "plato-estofado-de-pollo", activo: true },
  ],
  carbohidrato: [
    { platoId: "plato-arroz-blanco", activo: true },
    { platoId: "plato-camote-sancochado", activo: true },
    { platoId: "plato-quinua", activo: true },
  ],
  ensalada: [
    { platoId: "plato-ensalada-mediana", activo: true },
    { platoId: "plato-ensalada-grande", activo: true },
  ],
  bebida: [
    { platoId: "plato-chicha-morada", activo: true },
    { platoId: "plato-limonada", activo: true },
    { platoId: "plato-maracuya", activo: true },
  ],
});
