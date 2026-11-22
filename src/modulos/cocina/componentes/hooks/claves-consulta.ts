export const clavesCocina = {
  pedidos: ["pedidos", "cocina"] as const,
  etiqueta: (id: string) => ["pedidos", "cocina", "etiqueta", id] as const,
};
