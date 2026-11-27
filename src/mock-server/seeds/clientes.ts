import type { ClienteFichaDto, ComentarioClienteDto, PedidoHistorialDto } from "@/api";

export interface ClienteSemilla extends Omit<ClienteFichaDto, "imc"> {
  comentarios: ComentarioClienteDto[];
  historial: PedidoHistorialDto[];
}

type Base = Omit<ClienteSemilla, "comentarios" | "historial" | "ultimoPedidoEn">;

const PLATOS = ["Seco de pollo", "Lomo saltado", "Pescado a la plancha", "Estofado de pollo"];

function historialDe(indice: number, cantidad: number): PedidoHistorialDto[] {
  return Array.from({ length: cantidad }, (_, posicion) => {
    const dia = 20 - posicion * 2 - (indice % 2);
    return {
      codigo: `AM-${String(900 - indice * 20 - posicion).padStart(4, "0")}`,
      plato: PLATOS[(indice + posicion) % PLATOS.length] ?? PLATOS[0]!,
      fecha: `2026-10-${String(Math.max(dia, 1)).padStart(2, "0")}T13:10:00-05:00`,
      totalCentimos: 1790 + ((indice + posicion) % 3) * 200,
    };
  });
}

function comentariosDe(indice: number, cantidad: number): ComentarioClienteDto[] {
  const textos = [
    "Pidió menos sal en el plato de fondo.",
    "Prefiere la porción de carbohidrato en camote.",
    "Consultó por el plan de control de peso.",
    "Llegó tarde la entrega, se le avisó a reparto.",
    "Pidió cambiar el arroz por quinua.",
    "Solicita ensalada sin cebolla.",
  ];
  return Array.from({ length: cantidad }, (_, posicion) => ({
    fecha: `2026-10-${String(Math.max(25 - posicion * 3 - (indice % 3), 1)).padStart(2, "0")}T10:30:00-05:00`,
    texto: textos[(indice + posicion) % textos.length] ?? textos[0]!,
  }));
}

function cliente(base: Base, indice: number, pedidos: number, comentarios: number): ClienteSemilla {
  const historial = historialDe(indice, pedidos);
  return {
    ...base,
    ultimoPedidoEn: historial[0]?.fecha ?? null,
    comentarios: comentariosDe(indice, comentarios),
    historial,
  };
}

// TODO: reemplazar por GET /admin/clientes del backend (specs-backend/admin/BACKEND.md §7); los datos salen del perfil, el plan y el control de la web del cliente.
export const CLIENTES_DEMO: readonly ClienteSemilla[] = Object.freeze([
  cliente(
    {
      id: "cliente-carlos-ramirez",
      nombre: "Carlos Ramírez",
      registradoEn: "2026-08-14T09:00:00-05:00",
      edad: 34,
      sexo: "masculino",
      tallaCm: 175,
      pesoKg: 82,
      objetivo: "bajar_peso",
      comidasPorDia: 4,
      alergias: ["Maní"],
      noMeGusta: ["Hígado", "Cebolla cruda"],
      controlHoy: { hecho: true, almuerzoKcal: 650 },
    },
    0,
    7,
    6,
  ),
  cliente(
    {
      id: "cliente-rosa-diaz",
      nombre: "Rosa Díaz",
      registradoEn: "2026-09-02T11:20:00-05:00",
      edad: 41,
      sexo: "femenino",
      tallaCm: 160,
      pesoKg: 68,
      objetivo: "mantener_peso",
      comidasPorDia: 5,
      alergias: ["Mariscos", "Lácteos"],
      noMeGusta: ["Pescado"],
      controlHoy: { hecho: true, almuerzoKcal: 550 },
    },
    1,
    4,
    3,
  ),
  cliente(
    {
      id: "cliente-lucia-torres",
      nombre: "Lucía Torres",
      registradoEn: "2026-09-18T16:45:00-05:00",
      edad: 28,
      sexo: "femenino",
      tallaCm: 165,
      pesoKg: 58,
      objetivo: "subir_peso",
      comidasPorDia: 5,
      alergias: [],
      noMeGusta: ["Menestras"],
      controlHoy: { hecho: false, almuerzoKcal: null },
    },
    2,
    3,
    2,
  ),
  cliente(
    {
      id: "cliente-diego-paredes",
      nombre: "Diego Paredes",
      registradoEn: "2026-10-01T08:10:00-05:00",
      edad: 22,
      sexo: "masculino",
      tallaCm: 180,
      pesoKg: 74,
      objetivo: "subir_peso",
      comidasPorDia: 4,
      alergias: ["Gluten"],
      noMeGusta: [],
      controlHoy: { hecho: true, almuerzoKcal: 800 },
    },
    3,
    5,
    1,
  ),
  cliente(
    {
      id: "cliente-maria-lopez",
      nombre: "María López",
      registradoEn: "2026-10-09T13:00:00-05:00",
      edad: 52,
      sexo: "femenino",
      tallaCm: 158,
      pesoKg: 75,
      objetivo: "bajar_peso",
      comidasPorDia: 3,
      alergias: ["Huevo"],
      noMeGusta: ["Zapallo", "Betarraga"],
      controlHoy: { hecho: false, almuerzoKcal: null },
    },
    4,
    6,
    4,
  ),
  cliente(
    {
      id: "cliente-jorge-salazar",
      nombre: "Jorge Salazar",
      registradoEn: "2026-10-12T10:05:00-05:00",
      edad: 45,
      sexo: "masculino",
      tallaCm: 170,
      pesoKg: 90,
      objetivo: "bajar_peso",
      comidasPorDia: 3,
      alergias: [],
      noMeGusta: ["Pescado"],
      controlHoy: { hecho: true, almuerzoKcal: 600 },
    },
    5,
    2,
    0,
  ),
  cliente(
    {
      id: "cliente-ana-cruz",
      nombre: "Ana Cruz",
      registradoEn: "2026-10-15T17:30:00-05:00",
      edad: 31,
      sexo: "femenino",
      tallaCm: 168,
      pesoKg: 62,
      objetivo: "mantener_peso",
      comidasPorDia: 4,
      alergias: ["Soya"],
      noMeGusta: [],
      controlHoy: { hecho: true, almuerzoKcal: 520 },
    },
    6,
    3,
    5,
  ),
  cliente(
    {
      id: "cliente-pedro-vasquez",
      nombre: "Pedro Vásquez",
      registradoEn: "2026-10-20T09:40:00-05:00",
      edad: 38,
      sexo: "masculino",
      tallaCm: 178,
      pesoKg: 85,
      objetivo: "mantener_peso",
      comidasPorDia: 4,
      alergias: [],
      noMeGusta: ["Culantro"],
      controlHoy: { hecho: false, almuerzoKcal: null },
    },
    7,
    1,
    2,
  ),
  cliente(
    {
      id: "cliente-sofia-mendoza",
      nombre: "Sofía Mendoza",
      registradoEn: "2026-10-27T12:15:00-05:00",
      edad: 26,
      sexo: "femenino",
      tallaCm: 162,
      pesoKg: 55,
      objetivo: "mantener_peso",
      comidasPorDia: 5,
      alergias: ["Frutos secos"],
      noMeGusta: [],
      controlHoy: { hecho: true, almuerzoKcal: 500 },
    },
    8,
    2,
    1,
  ),
  cliente(
    {
      id: "cliente-luis-herrera",
      nombre: "Luis Herrera",
      registradoEn: "2026-11-03T15:00:00-05:00",
      edad: 49,
      sexo: "masculino",
      tallaCm: 172,
      pesoKg: 95,
      objetivo: "bajar_peso",
      comidasPorDia: 3,
      alergias: [],
      noMeGusta: ["Pollo"],
      controlHoy: { hecho: true, almuerzoKcal: 580 },
    },
    9,
    2,
    2,
  ),
  cliente(
    {
      id: "cliente-valeria-rojas",
      nombre: "Valeria Rojas",
      registradoEn: "2026-11-10T08:50:00-05:00",
      edad: 24,
      sexo: "femenino",
      tallaCm: 170,
      pesoKg: 60,
      objetivo: "subir_peso",
      comidasPorDia: 5,
      alergias: ["Pescado"],
      noMeGusta: ["Ají"],
      controlHoy: { hecho: false, almuerzoKcal: null },
    },
    10,
    0,
    0,
  ),
  cliente(
    {
      id: "cliente-miguel-quispe",
      nombre: "Miguel Quispe",
      registradoEn: "2026-11-15T14:25:00-05:00",
      edad: 57,
      sexo: "masculino",
      tallaCm: 168,
      pesoKg: 79,
      objetivo: "mantener_peso",
      comidasPorDia: 3,
      alergias: [],
      noMeGusta: [],
      controlHoy: { hecho: true, almuerzoKcal: 620 },
    },
    11,
    1,
    0,
  ),
]);
