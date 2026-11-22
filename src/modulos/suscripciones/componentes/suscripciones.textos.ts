export const textosSuscripciones = {
  titulo: "Suscripciones",
  descripcion:
    "Aquí se verán los planes de suscripción y quién los tiene. Por ahora la sección está bloqueada.",
  bloqueo: {
    titulo: "Suscripciones",
    texto: "Este módulo todavía no está disponible porque aún no hay planes de suscripción.",
  },
  vistaPrevia: "Vista de ejemplo, sin datos reales",
  planes: {
    titulo: "Planes",
    lista: [
      { id: "semanal", nombre: "Semanal", detalle: "5 almuerzos por semana" },
      { id: "quincenal", nombre: "Quincenal", detalle: "10 almuerzos en 15 días" },
      { id: "mensual", nombre: "Mensual", detalle: "20 almuerzos al mes" },
    ],
  },
  tabla: {
    titulo: "Suscripciones de ejemplo",
    vacio: "Aún no hay suscripciones.",
    columnas: {
      cliente: "Cliente",
      plan: "Plan",
      dias: "Días",
      inicio: "Inicio",
      fin: "Fin",
      estado: "Estado",
    },
    filas: [
      {
        id: "ejemplo-1",
        cliente: "Cliente de ejemplo 1",
        plan: "Semanal",
        dias: "Lunes a viernes",
        inicio: "1 nov",
        fin: "7 nov",
        estado: "Activa",
      },
      {
        id: "ejemplo-2",
        cliente: "Cliente de ejemplo 2",
        plan: "Mensual",
        dias: "Lunes, miércoles y viernes",
        inicio: "1 nov",
        fin: "30 nov",
        estado: "Activa",
      },
      {
        id: "ejemplo-3",
        cliente: "Cliente de ejemplo 3",
        plan: "Quincenal",
        dias: "Lunes a viernes",
        inicio: "15 oct",
        fin: "29 oct",
        estado: "Vencida",
      },
    ],
  },
} as const;
