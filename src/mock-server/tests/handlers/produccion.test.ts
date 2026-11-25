import { beforeEach, describe, expect, it } from "vitest";
import { esErrorApi, esquemaProduccionDelDiaDto } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { fijarAhora } from "@/mock-server/utils";

const produccion = servidorMock.produccion;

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

describe("handlerProduccion", () => {
  beforeEach(() => {
    localStorage.clear();
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    reiniciarServidorMock();
  });

  it("sin sesión responde 401 y el repartidor 403", () => {
    expect(error(() => produccion.obtener({}))).toMatchObject({ estado: 401 });
    ingresarComo("repartidor1@ambrosia.com");
    expect(error(() => produccion.obtener({}))).toMatchObject({
      estado: 403,
      codigo: "SIN_PERMISO",
    });
  });

  describe.each(["cocinero@ambrosia.com", "administrador@ambrosia.com"])("como %s", (correo) => {
    beforeEach(() => ingresarComo(correo));

    it("cuenta solo los pedidos con pago confirmado y separa los ya preparados", () => {
      const resultado = produccion.obtener({});
      expect(esquemaProduccionDelDiaDto.safeParse(resultado).success).toBe(true);
      expect(resultado).toMatchObject({
        dia: "2026-11-21",
        porcionesAPreparar: 10,
        porcionesPreparadas: 6,
      });
    });

    it("suma los gramos de cada componente y los pendientes", () => {
      const { componentes } = produccion.obtener({ tamano: 50 });
      expect(componentes.total).toBe(12);
      expect(componentes.items.slice(0, 4)).toEqual([
        {
          tipo: "plato",
          nombre: "Estofado de pollo",
          porciones: 2,
          gramosTotales: 590,
          gramosPendientes: 300,
        },
        {
          tipo: "plato",
          nombre: "Lomo saltado",
          porciones: 2,
          gramosTotales: 530,
          gramosPendientes: 270,
        },
        {
          tipo: "plato",
          nombre: "Pescado a la plancha",
          porciones: 3,
          gramosTotales: 630,
          gramosPendientes: 220,
        },
        {
          tipo: "plato",
          nombre: "Seco de pollo",
          porciones: 3,
          gramosTotales: 740,
          gramosPendientes: 240,
        },
      ]);
      expect(componentes.items.find(({ nombre }) => nombre === "Arroz blanco")).toMatchObject({
        tipo: "carbohidrato",
        porciones: 5,
        gramosTotales: 580,
      });
      expect(componentes.items.at(-1)?.tipo).toBe("bebida");
    });

    it("filtra por tipo de comida sin cambiar los totales del día", () => {
      const menu = produccion.obtener({ tipo: "plato", tamano: 50 });
      expect(menu).toMatchObject({ porcionesAPreparar: 10, porcionesPreparadas: 6 });
      expect(menu.componentes.total).toBe(4);
      expect(menu.componentes.items.every(({ tipo }) => tipo === "plato")).toBe(true);
      const bebidas = produccion.obtener({ tipo: "bebida", tamano: 50 });
      expect(bebidas.componentes.items.length).toBeGreaterThan(0);
      expect(bebidas.componentes.items.every(({ tipo }) => tipo === "bebida")).toBe(true);
      const ensaladas = produccion.obtener({ tipo: "ensalada", tamano: 50 });
      expect(ensaladas.componentes.items.every(({ tipo }) => tipo === "ensalada")).toBe(true);
      expect(() => produccion.obtener({ tipo: "postre" })).toThrow();
    });

    it("pagina los componentes", () => {
      expect(produccion.obtener({ pagina: 1, tamano: 10 }).componentes.items).toHaveLength(10);
      expect(produccion.obtener({ pagina: 2, tamano: 10 }).componentes.items).toHaveLength(2);
    });

    it("otro día no tiene producción", () => {
      expect(produccion.obtener({ dia: "2026-11-20" })).toMatchObject({
        porcionesAPreparar: 0,
        porcionesPreparadas: 0,
      });
    });

    it("rechaza consultas inválidas con 422", () => {
      expect(error(() => produccion.obtener({ dia: "hoy" }))).toMatchObject({ estado: 422 });
      expect(error(() => produccion.obtener({ pagina: 0 }))).toMatchObject({ estado: 422 });
    });

    it("al marcar un pedido como listo suben las porciones preparadas; un pago nuevo suma a preparar", () => {
      servidorMock.cocina.listo("pedido-am-0417");
      expect(produccion.obtener({}).porcionesPreparadas).toBe(7);
      servidorMock.sesion.cerrar();
      ingresarComo("administrador@ambrosia.com");
      servidorMock.pagos.confirmar("pedido-am-0421");
      ingresarComo(correo);
      expect(produccion.obtener({}).porcionesAPreparar).toBe(11);
    });
  });
});
