import { describe, expect, it } from "vitest";
import {
  ENDPOINTS,
  esquemaConsultaPedidosAsignadosDto,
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
        pedidos: [pedido],
      }).success,
    ).toBe(true);
    expect(
      esquemaPedidosAsignadosDto.safeParse({
        dia: "2026-11-24",
        enCamino: -1,
        entregados: 0,
        repartidores: [],
        pedidos: [],
      }).success,
    ).toBe(false);
  });
});
