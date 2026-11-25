import { beforeEach, describe, expect, it } from "vitest";
import { esErrorApi, esquemaContadoresDto, esquemaResumenDiaDto } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { escribirDb } from "@/mock-server/db";
import { fijarAhora } from "@/mock-server/utils";

const dashboard = servidorMock.dashboard;

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (esErrorApi(e)) return { estado: e.estado, codigo: e.codigo };
    throw e;
  }
  throw new Error("no lanzó");
}

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("handlerDashboard", () => {
  beforeEach(() => {
    localStorage.clear();
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    reiniciarServidorMock();
  });

  it("sin sesión responde 401", () => {
    expect(error(() => dashboard.resumen({}))).toMatchObject({ estado: 401 });
    expect(error(() => dashboard.contadores())).toMatchObject({ estado: 401 });
  });

  it("el resumen es solo del administrador", () => {
    for (const correo of ["cocinero@ambrosia.com", "repartidor1@ambrosia.com"]) {
      ingresarComo(correo);
      expect(error(() => dashboard.resumen({}))).toMatchObject({
        estado: 403,
        codigo: "SIN_PERMISO",
      });
    }
  });

  describe("resumen del día", () => {
    beforeEach(() => ingresarComo("administrador@ambrosia.com"));

    it("calcula pedidos, entregados, ventas confirmadas y pagos por confirmar", () => {
      const resumen = dashboard.resumen({});
      expect(esquemaResumenDiaDto.safeParse(resumen).success).toBe(true);
      expect(resumen).toMatchObject({
        dia: "2026-11-21",
        pedidos: 14,
        entregados: 2,
        ventasCentimos: 21400,
        pagosPorConfirmar: 3,
      });
    });

    it("cuenta los pedidos por etapa", () => {
      const { porEstado } = dashboard.resumen({});
      expect(porEstado.map(({ estado, cantidad }) => [estado, cantidad])).toEqual([
        ["pago_por_confirmar", 3],
        ["pago_rechazado", 1],
        ["por_preparar", 2],
        ["en_cocina", 2],
        ["listo_para_entregar", 2],
        ["en_camino", 2],
        ["entregado", 2],
      ]);
    });

    it("cuenta por franja, con Inmediata primero y las franjas activas aunque no tengan pedidos", () => {
      const { porFranja } = dashboard.resumen({});
      expect(porFranja).toEqual([
        { franja: "Inmediata", cantidad: 3 },
        { franja: "12:00 – 12:30", cantidad: 7 },
        { franja: "12:30 – 1:00", cantidad: 3 },
        { franja: "1:00 – 1:30", cantidad: 1 },
        { franja: "1:30 – 2:00", cantidad: 0 },
      ]);
    });

    it("lista los platos más pedidos de mayor a menor", () => {
      expect(dashboard.resumen({}).platosMasPedidos).toEqual([
        { plato: "Pescado a la plancha", cantidad: 4 },
        { plato: "Seco de pollo", cantidad: 4 },
        { plato: "Estofado de pollo", cantidad: 3 },
        { plato: "Lomo saltado", cantidad: 3 },
      ]);
    });

    it("devuelve como máximo 4 platos aunque se hayan pedido más", () => {
      const { dia } = dashboard.resumen({});
      escribirDb((db) => {
        const extras = db.pedidos
          .filter((pedido) => pedido.dia === dia)
          .slice(0, 3)
          .map((pedido, indice) => ({
            ...pedido,
            id: `pedido-extra-${indice}`,
            codigo: `AM-990${indice}`,
            plato: { ...pedido.plato, nombre: `Plato extra ${indice}` },
          }));
        return { ...db, pedidos: [...db.pedidos, ...extras] };
      });
      const { platosMasPedidos } = dashboard.resumen({});
      expect(platosMasPedidos).toHaveLength(4);
      expect(platosMasPedidos[0]).toEqual({ plato: "Pescado a la plancha", cantidad: 4 });
    });

    it("confirmar un pago sube las ventas y baja los pagos por confirmar", () => {
      servidorMock.pagos.confirmar("pedido-am-0421");
      expect(dashboard.resumen({})).toMatchObject({ ventasCentimos: 23590, pagosPorConfirmar: 2 });
    });

    it("otro día no tiene datos y un día inválido da 422", () => {
      expect(dashboard.resumen({ dia: "2026-11-20" })).toMatchObject({
        pedidos: 0,
        ventasCentimos: 0,
        platosMasPedidos: [],
      });
      expect(error(() => dashboard.resumen({ dia: "ayer" }))).toMatchObject({ estado: 422 });
    });
  });

  describe("contadores del menú", () => {
    it("el administrador recibe los tres", () => {
      ingresarComo("administrador@ambrosia.com");
      const contadores = dashboard.contadores();
      expect(esquemaContadoresDto.safeParse(contadores).success).toBe(true);
      expect(contadores).toEqual({ pagosPorConfirmar: 3, porPreparar: 2, listos: 2 });
    });

    it("el cocinero solo recibe «por preparar»", () => {
      ingresarComo("cocinero@ambrosia.com");
      expect(dashboard.contadores()).toEqual({ porPreparar: 2 });
    });

    it("el repartidor no recibe contadores", () => {
      ingresarComo("repartidor1@ambrosia.com");
      expect(dashboard.contadores()).toEqual({});
    });

    it("se actualizan cuando cambian los pedidos", () => {
      ingresarComo("administrador@ambrosia.com");
      servidorMock.pagos.confirmar("pedido-am-0421");
      expect(dashboard.contadores()).toEqual({ pagosPorConfirmar: 2, porPreparar: 3, listos: 2 });
    });
  });
});
