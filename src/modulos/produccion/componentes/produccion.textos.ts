export const textosProduccion = {
  titulo: "Producción del día",
  descripcion:
    "Cuántas porciones preparar hoy y cuántos gramos de cada componente necesitas, con lo que ya está preparado.",
  indicadores: {
    aPreparar: "Total porciones a preparar",
    preparadas: "Porciones preparadas",
    detallePreparadas: (porcentaje: number) => `${porcentaje} % del total`,
  },
  filtro: {
    etiqueta: "Filtrar por comida",
    todos: "Todos",
    tipos: {
      plato: "Menú",
      carbohidrato: "Carbohidratos",
      bebida: "Bebidas",
      ensalada: "Ensaladas",
    },
  },
  cargando: "Cargando la producción del día",
  errorCarga: {
    titulo: "No pudimos cargar la producción",
    texto: "Revisa tu conexión e inténtalo de nuevo.",
  },
  vacio: "Todavía no hay pedidos con pago confirmado para preparar.",
  tabla: {
    titulo: "Producción por comida",
    unidad: "comidas",
    vacio: "No hay comidas para este filtro.",
    columnas: { comida: "Comida", porciones: "Porciones", total: "Total del día" },
    cantidad: (valor: number, unidad: string) => `${valor} ${unidad}`,
    tipos: {
      plato: "Menú",
      carbohidrato: "Carbohidrato",
      ensalada: "Ensalada",
      bebida: "Bebida",
    },
  },
} as const;
