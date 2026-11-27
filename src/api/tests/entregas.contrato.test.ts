import { describe, expect, it } from "vitest";
import {
  ENDPOINTS,
  esquemaConsultaMisEntregasDto,
  esquemaConsultaPedidosAsignadosDto,
  esquemaMisEntregasDto,
  esquemaPedidoAsignadoDto,
  esquemaPedidosAsignadosDto,
} from "@/api";

const pedido = {
  id: "pedido-am-0413",
  codigo: "AM-0413",
  franja: "Inmediata",
  cliente: "Ana Cruz",
  plato: "Lomo saltado",
  direccion: "Calle Elías Aguirre 702, Chiclayo",
  repartidor: { id: "usuario-repartidor-1", nombre: "Pedro Silva" },
  estado: "en_camino",
  asignadoEn: "2026-11-24T13:54:00.000Z",
  entregadoEn: null,
};

describe("contrato de pedidos asignados", () => {
  it("el endpoint es GET /admin/entregas/asignados", () => {
    expect(ENDPOINTS.entregas.asignados).toEqual({
      metodo: "GET",
      ruta: "/admin/entregas/asignados",
    });
  });

  it("la consulta acepta día y repartidor opcionales y rechaza ids inválidos", () => {
    expect(esquemaConsultaPedidosAsignadosDto.safeParse({}).success).toBe(true);
    expect(
      esquemaConsultaPedidosAsignadosDto.safeParse({
        dia: "2026-11-24",
        repartidorId: "usuario-repartidor-1",
      }).success,
    ).toBe(true);
    expect(esquemaConsultaPedidosAsignadosDto.safeParse({ repartidorId: "../x" }).success).toBe(
      false,
    );
    expect(esquemaConsultaPedidosAsignadosDto.safeParse({ dia: "24/11/2026" }).success).toBe(false);
  });

  it("el pedido asignado solo puede estar en camino o entregado y exige repartidor", () => {
    expect(esquemaPedidoAsignadoDto.safeParse(pedido).success).toBe(true);
    expect(esquemaPedidoAsignadoDto.safeParse({ ...pedido, estado: "en_cocina" }).success).toBe(
      false,
    );
    expect(esquemaPedidoAsignadoDto.safeParse({ ...pedido, repartidor: null }).success).toBe(false);
  });

  it("la respuesta trae totales, resumen por repartidor y pedidos", () => {
    expect(
      esquemaPedidosAsignadosDto.safeParse({
        dia: "2026-11-24",
        enCamino: 1,
        entregados: 0,
        repartidores: [{ ...pedido.repartidor, enCamino: 1, entregados: 0 }],
        pedidos: { items: [pedido], total: 1, pagina: 1, tamano: 10 },
      }).success,
    ).toBe(true);
    expect(
      esquemaPedidosAsignadosDto.safeParse({
        dia: "2026-11-24",
        enCamino: -1,
        entregados: 0,
        repartidores: [],
        pedidos: { items: [], total: 0, pagina: 1, tamano: 10 },
      }).success,
    ).toBe(false);
  });

  it("la consulta pagina con valores por defecto y tope de tamaño", () => {
    expect(esquemaConsultaPedidosAsignadosDto.parse({})).toMatchObject({ pagina: 1, tamano: 10 });
    expect(esquemaConsultaPedidosAsignadosDto.parse({ pagina: "3" }).pagina).toBe(3);
    expect(esquemaConsultaPedidosAsignadosDto.safeParse({ tamano: 51 }).success).toBe(false);
    expect(esquemaConsultaPedidosAsignadosDto.safeParse({ pagina: 0 }).success).toBe(false);
  });

  it("la respuesta rechaza una página con más ítems que el tope", () => {
    const items = Array.from({ length: 51 }, (_, indice) => ({
      ...pedido,
      id: `pedido-${indice}`,
    }));
    expect(
      esquemaPedidosAsignadosDto.safeParse({
        dia: "2026-11-24",
        enCamino: 0,
        entregados: 0,
        repartidores: [],
        pedidos: { items, total: 51, pagina: 1, tamano: 50 },
      }).success,
    ).toBe(false);
  });
});

describe("contrato de mis entregas", () => {
  const entrega = {
    id: "pedido-am-0413",
    codigo: "AM-0413",
    estado: "en_camino",
    cliente: { nombre: "Ana Cruz", telefono: "987654321" },
    plato: "Lomo saltado",
    direccion: null,
    referencia: null,
  };

  it("la consulta acepta día y página", () => {
    expect(esquemaConsultaMisEntregasDto.parse({})).toMatchObject({ pagina: 1, tamano: 10 });
    expect(esquemaConsultaMisEntregasDto.safeParse({ dia: "2026-11-24", pagina: 2 }).success).toBe(
      true,
    );
    expect(esquemaConsultaMisEntregasDto.safeParse({ pagina: -1 }).success).toBe(false);
  });

  it("las entregas llegan paginadas junto a los totales del día", () => {
    expect(
      esquemaMisEntregasDto.safeParse({
        dia: "2026-11-24",
        porEntregar: 1,
        entregadosHoy: 0,
        entregas: { items: [entrega], total: 1, pagina: 1, tamano: 10 },
      }).success,
    ).toBe(true);
    expect(
      esquemaMisEntregasDto.safeParse({
        dia: "2026-11-24",
        porEntregar: 1,
        entregadosHoy: 0,
        entregas: [entrega],
      }).success,
    ).toBe(false);
  });
});
