import type {
  CambioEstadoDto,
  EstadoPagoDto,
  EstadoPedidoDto,
  ItemPorcionDto,
  PedidoAdminDto,
  TipoEntregaDto,
} from "@/api";
import { CLIENTES_DEMO } from "./clientes";

export type PedidoSemilla = Omit<PedidoAdminDto, "pago"> & {
  pago: PedidoAdminDto["pago"] & {
    resueltoPorId: string | null;
    resueltoEn: string | null;
    motivoRechazo: string | null;
  };
};

type Metodo = PedidoAdminDto["pago"]["metodo"];

interface Esbozo {
  n: number;
  hora: string;
  clienteId: string;
  tipo: TipoEntregaDto;
  franja: string;
  estado: EstadoPedidoDto;
  pago: EstadoPagoDto;
  listo?: boolean;
  repartidor?: 1 | 2;
  metodo: Metodo;
  plato: [string, number];
  carbohidrato: [string, number];
  bebida: [string, number] | null;
  ensalada: [string, number] | null;
  total: number;
  nota?: string;
  cubiertos?: boolean;
  direccion?: [string, string];
  motivoRechazo?: string;
}

const REPARTIDORES = {
  1: { id: "usuario-repartidor-1", nombre: "Pedro Silva" },
  2: { id: "usuario-repartidor-2", nombre: "Jorge Ruiz" },
} as const;

const NOMBRES_METODO: Record<Metodo, string> = {
  yape: "Yape",
  plin: "Plin",
  transferencia: "Transferencia",
};

// TODO: reemplazar por la captura de pago real (URL firmada del backend, BACKEND.md §9).
export function crearCapturaDemo(metodo: Metodo, montoCentimos: number): string {
  const monto = `S/ ${(montoCentimos / 100).toFixed(2)}`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320" viewBox="0 0 240 320">` +
    `<rect width="240" height="320" fill="#F1F6E8"/>` +
    `<rect x="16" y="16" width="208" height="288" rx="14" fill="#FFFFFF" stroke="#D5DFC8"/>` +
    `<text x="120" y="70" font-family="Arial" font-size="18" font-weight="700" text-anchor="middle" fill="#183d0a">${NOMBRES_METODO[metodo]}</text>` +
    `<text x="120" y="130" font-family="Arial" font-size="13" text-anchor="middle" fill="#55684a">Pago realizado</text>` +
    `<text x="120" y="180" font-family="Arial" font-size="30" font-weight="700" text-anchor="middle" fill="#183d0a">${monto}</text>` +
    `<text x="120" y="230" font-family="Arial" font-size="12" text-anchor="middle" fill="#55684a">Captura de demostración</text>` +
    `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function item([nombre, gramos]: [string, number]): ItemPorcionDto {
  return { nombre, gramos };
}

function sumarMinutos(iso: string, minutos: number): string {
  return new Date(new Date(iso).getTime() + minutos * 60_000).toISOString();
}

function historial(esbozo: Esbozo, creadoEn: string): CambioEstadoDto[] {
  const secuencia: EstadoPedidoDto[] =
    esbozo.tipo === "delivery"
      ? ["recibido", "en_cocina", "en_camino", "entregado"]
      : ["recibido", "en_cocina", "listo_para_recoger", "entregado"];
  const hasta = secuencia.indexOf(esbozo.estado);
  const repartidor = esbozo.repartidor ? REPARTIDORES[esbozo.repartidor].id : null;
  return secuencia.slice(0, hasta + 1).map((estado, posicion) => ({
    estado,
    en: sumarMinutos(creadoEn, posicion * 12),
    usuarioId:
      estado === "recibido"
        ? null
        : estado === "en_cocina" || estado === "listo_para_recoger"
          ? "usuario-cocinero"
          : estado === "en_camino"
            ? "usuario-administrador"
            : (repartidor ?? "usuario-administrador"),
  }));
}

function construir(dia: string, esbozo: Esbozo): PedidoSemilla {
  const cliente = CLIENTES_DEMO.find(({ id }) => id === esbozo.clienteId);
  if (!cliente) throw new Error(`Cliente de semilla inexistente: ${esbozo.clienteId}`);
  const indice = CLIENTES_DEMO.indexOf(cliente);
  const creadoEn = `${dia}T${esbozo.hora}:00-05:00`;
  const resuelto = esbozo.pago !== "por_confirmar";
  const listoEnCocinaEn =
    esbozo.tipo === "delivery" && esbozo.listo ? sumarMinutos(creadoEn, 30) : null;

  return {
    id: `pedido-am-${String(esbozo.n).padStart(4, "0")}`,
    codigo: `AM-${String(esbozo.n).padStart(4, "0")}`,
    dia,
    creadoEn,
    cliente: {
      id: cliente.id,
      nombre: cliente.nombre,
      telefono: `+5198700${String(indice).padStart(4, "0")}`,
    },
    alergias: [...cliente.alergias],
    nota: esbozo.nota ?? null,
    plato: {
      nombre: esbozo.plato[0],
      gramos: esbozo.plato[1],
      carbohidrato: item(esbozo.carbohidrato),
      bebida: esbozo.bebida ? item(esbozo.bebida) : null,
      ensalada: esbozo.ensalada ? item(esbozo.ensalada) : null,
      cubiertos: esbozo.cubiertos ?? true,
      extras: [],
    },
    tipoEntrega: esbozo.tipo,
    franja: esbozo.franja,
    direccion:
      esbozo.tipo === "delivery" ? (esbozo.direccion?.[0] ?? "Av. Balta 1234, Chiclayo") : null,
    referencia: esbozo.tipo === "delivery" ? (esbozo.direccion?.[1] ?? "Frente al grifo") : null,
    repartidor: esbozo.repartidor ? { ...REPARTIDORES[esbozo.repartidor] } : null,
    pago: {
      metodo: esbozo.metodo,
      montoCentimos: esbozo.total,
      numeroOperacion: esbozo.n % 3 === 0 ? null : String(400000 + esbozo.n * 37),
      capturaUrl: crearCapturaDemo(esbozo.metodo, esbozo.total),
      estado: esbozo.pago,
      resueltoPorId: resuelto ? "usuario-administrador" : null,
      resueltoEn: resuelto ? sumarMinutos(creadoEn, 4) : null,
      motivoRechazo: esbozo.pago === "rechazado" ? (esbozo.motivoRechazo ?? null) : null,
    },
    estado: esbozo.estado,
    listoEnCocinaEn,
    totalCentimos: esbozo.total,
    historialEstados: historial(esbozo, creadoEn),
  };
}

const ESBOZOS: readonly Esbozo[] = [
  {
    n: 421,
    hora: "10:05",
    clienteId: "cliente-carlos-ramirez",
    tipo: "delivery",
    franja: "Inmediata",
    estado: "recibido",
    pago: "por_confirmar",
    metodo: "yape",
    plato: ["Seco de pollo", 260],
    carbohidrato: ["Arroz blanco", 110],
    bebida: ["Chicha morada con stevia", 250],
    ensalada: ["Ensalada fresca", 100],
    total: 2190,
    nota: "Tocar el timbre dos veces.",
  },
  {
    n: 422,
    hora: "10:12",
    clienteId: "cliente-rosa-diaz",
    tipo: "recojo",
    franja: "12:30 – 1:00",
    estado: "recibido",
    pago: "por_confirmar",
    metodo: "plin",
    plato: ["Pescado a la plancha", 230],
    carbohidrato: ["Camote sancochado", 130],
    bebida: null,
    ensalada: ["César de pollo", 180],
    total: 2490,
  },
  {
    n: 423,
    hora: "10:20",
    clienteId: "cliente-lucia-torres",
    tipo: "delivery",
    franja: "1:00 – 1:30",
    estado: "recibido",
    pago: "por_confirmar",
    metodo: "transferencia",
    plato: ["Lomo saltado", 300],
    carbohidrato: ["Arroz blanco", 150],
    bebida: ["Maracuyá natural", 250],
    ensalada: null,
    total: 2490,
    direccion: ["Calle San José 456, Chiclayo", "Casa verde de dos pisos"],
  },
  {
    n: 420,
    hora: "09:40",
    clienteId: "cliente-diego-paredes",
    tipo: "delivery",
    franja: "12:00 – 12:30",
    estado: "recibido",
    pago: "rechazado",
    metodo: "yape",
    plato: ["Estofado de pollo", 280],
    carbohidrato: ["Quinua cocida", 120],
    bebida: null,
    ensalada: ["Ensalada fresca", 100],
    total: 1990,
    motivoRechazo: "El monto de la captura no coincide.",
  },
  {
    n: 419,
    hora: "09:30",
    clienteId: "cliente-maria-lopez",
    tipo: "delivery",
    franja: "12:30 – 1:00",
    estado: "recibido",
    pago: "confirmado",
    metodo: "yape",
    plato: ["Pescado a la plancha", 220],
    carbohidrato: ["Camote sancochado", 140],
    bebida: ["Limonada con stevia", 250],
    ensalada: ["Ensalada fresca", 120],
    total: 2290,
    nota: "Sin sal, por favor.",
    direccion: ["Av. Luis Gonzales 890, Chiclayo", "Al costado de la botica"],
  },
  {
    n: 418,
    hora: "09:22",
    clienteId: "cliente-jorge-salazar",
    tipo: "recojo",
    franja: "12:00 – 12:30",
    estado: "recibido",
    pago: "confirmado",
    metodo: "plin",
    plato: ["Seco de pollo", 240],
    carbohidrato: ["Arroz blanco", 100],
    bebida: null,
    ensalada: null,
    total: 1790,
  },
  {
    n: 417,
    hora: "09:10",
    clienteId: "cliente-ana-cruz",
    tipo: "delivery",
    franja: "12:00 – 12:30",
    estado: "en_cocina",
    pago: "confirmado",
    metodo: "transferencia",
    plato: ["Lomo saltado", 270],
    carbohidrato: ["Quinua cocida", 110],
    bebida: ["Chicha morada con stevia", 250],
    ensalada: ["Ensalada fresca", 100],
    total: 2590,
  },
  {
    n: 416,
    hora: "09:02",
    clienteId: "cliente-pedro-vasquez",
    tipo: "recojo",
    franja: "12:30 – 1:00",
    estado: "en_cocina",
    pago: "confirmado",
    metodo: "yape",
    plato: ["Estofado de pollo", 300],
    carbohidrato: ["Arroz blanco", 140],
    bebida: null,
    ensalada: null,
    total: 1790,
  },
  {
    n: 415,
    hora: "08:50",
    clienteId: "cliente-sofia-mendoza",
    tipo: "delivery",
    franja: "12:00 – 12:30",
    estado: "en_cocina",
    pago: "confirmado",
    listo: true,
    metodo: "plin",
    plato: ["Pescado a la plancha", 210],
    carbohidrato: ["Camote sancochado", 120],
    bebida: ["Maracuyá natural", 250],
    ensalada: ["César de pollo", 170],
    total: 2690,
    nota: "Entregar en recepción.",
    direccion: ["Av. Sáenz Peña 321, Chiclayo", "Edificio azul, piso 2"],
  },
  {
    n: 414,
    hora: "08:44",
    clienteId: "cliente-luis-herrera",
    tipo: "recojo",
    franja: "12:00 – 12:30",
    estado: "listo_para_recoger",
    pago: "confirmado",
    metodo: "yape",
    plato: ["Seco de pollo", 250],
    carbohidrato: ["Arroz blanco", 120],
    bebida: ["Limonada con stevia", 250],
    ensalada: null,
    total: 1990,
  },
  {
    n: 413,
    hora: "08:30",
    clienteId: "cliente-ana-cruz",
    tipo: "delivery",
    franja: "Inmediata",
    estado: "en_camino",
    pago: "confirmado",
    listo: true,
    repartidor: 1,
    metodo: "yape",
    plato: ["Lomo saltado", 260],
    carbohidrato: ["Arroz blanco", 120],
    bebida: null,
    ensalada: ["Ensalada fresca", 100],
    total: 2290,
    direccion: ["Calle Elías Aguirre 702, Chiclayo", "Portón negro"],
  },
  {
    n: 412,
    hora: "08:20",
    clienteId: "cliente-miguel-quispe",
    tipo: "delivery",
    franja: "12:00 – 12:30",
    estado: "en_camino",
    pago: "confirmado",
    listo: true,
    repartidor: 2,
    metodo: "transferencia",
    plato: ["Estofado de pollo", 290],
    carbohidrato: ["Camote sancochado", 130],
    bebida: ["Chicha morada con stevia", 250],
    ensalada: null,
    total: 2090,
    direccion: ["Av. Bolognesi 1500, Chiclayo", "Frente al colegio"],
  },
  {
    n: 411,
    hora: "08:05",
    clienteId: "cliente-carlos-ramirez",
    tipo: "delivery",
    franja: "Inmediata",
    estado: "entregado",
    pago: "confirmado",
    listo: true,
    repartidor: 1,
    metodo: "plin",
    plato: ["Seco de pollo", 250],
    carbohidrato: ["Arroz blanco", 100],
    bebida: null,
    ensalada: null,
    total: 1790,
  },
  {
    n: 410,
    hora: "07:55",
    clienteId: "cliente-rosa-diaz",
    tipo: "recojo",
    franja: "12:00 – 12:30",
    estado: "entregado",
    pago: "confirmado",
    metodo: "yape",
    plato: ["Pescado a la plancha", 200],
    carbohidrato: ["Quinua cocida", 100],
    bebida: ["Maracuyá natural", 250],
    ensalada: ["Ensalada fresca", 90],
    total: 2090,
  },
];

// TODO: reemplazar por GET /admin/pedidos del backend (BACKEND.md §8); estos pedidos los crea la web del cliente.
export function crearPedidosDemo(dia: string): PedidoSemilla[] {
  return ESBOZOS.map((esbozo) => construir(dia, esbozo));
}
