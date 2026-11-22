import { beforeEach, describe, expect, it } from "vitest";
import { esErrorApi, esquemaEtiquetaDto, esquemaPedidoCocinaDto } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { leerDb } from "@/mock-server/db";
import { fijarAhora } from "@/mock-server/utils";

const cocina = servidorMock.cocina;

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (esErrorApi(e)) return { estado: e.estado, codigo: e.codigo };
    throw e;
  }
  throw new Error("no lanzó");
}

function pedidoDb(id: string) {
  const pedido = leerDb().pedidos.find((candidato) => candidato.id === id);
  if (!pedido) throw new Error("pedido inexistente");
  return pedido;
}

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("handlerCocina", () => {
  beforeEach(() => {
    localStorage.clear();
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    reiniciarServidorMock();
  });

  it("sin sesión responde 401 y el repartidor 403", () => {
    expect(error(() => cocina.pedidos({}))).toMatchObject({ estado: 401 });
    ingresarComo("repartidor1@ambrosia.com");
    expect(error(() => cocina.pedidos({}))).toMatchObject({ estado: 403, codigo: "SIN_PERMISO" });
    expect(error(() => cocina.empezar("pedido-am-0419"))).toMatchObject({ estado: 403 });
    expect(error(() => cocina.listo("pedido-am-0417"))).toMatchObject({ estado: 403 });
    expect(error(() => cocina.etiqueta("pedido-am-0415"))).toMatchObject({ estado: 403 });
  });

  describe.each(["cocinero@ambrosia.com", "administrador@ambrosia.com"])("como %s", (correo) => {
    beforeEach(() => ingresarComo(correo));

    it("solo lista pedidos con pago confirmado que siguen en cocina", () => {
      const pedidos = cocina.pedidos({});
      expect(pedidos.map(({ codigo }) => codigo)).toEqual([
        "AM-0414",
        "AM-0415",
        "AM-0416",
        "AM-0417",
        "AM-0418",
        "AM-0419",
      ]);
      expect(pedidos.every((p) => esquemaPedidoCocinaDto.safeParse(p).success)).toBe(true);
      expect(pedidos.map(({ etapa }) => etapa)).toEqual([
        "listo_para_entregar",
        "listo_para_entregar",
        "en_cocina",
        "en_cocina",
        "por_preparar",
        "por_preparar",
      ]);
    });

    it("el DTO no trae datos de pago, montos ni teléfono", () => {
      const texto = JSON.stringify(cocina.pedidos({}));
      for (const prohibido of ["pago", "monto", "total", "telefono", "yape", "capturaUrl"]) {
        expect(texto.toLowerCase()).not.toContain(prohibido.toLowerCase());
      }
    });

    it("filtra por franja", () => {
      expect(cocina.pedidos({ franja: "12:00 – 12:30" }).map(({ codigo }) => codigo)).toEqual([
        "AM-0414",
        "AM-0415",
        "AM-0417",
        "AM-0418",
      ]);
      expect(cocina.pedidos({ franja: "9:00 – 9:30" })).toEqual([]);
    });

    it("empezar pasa un pedido a «en cocina» y guarda quién", () => {
      const pedido = cocina.empezar("pedido-am-0419");
      expect(pedido.etapa).toBe("en_cocina");
      expect(pedidoDb("pedido-am-0419").historialEstados.at(-1)).toMatchObject({
        estado: "en_cocina",
      });
    });

    it("marcar listo: el recojo pasa a listo_para_recoger", () => {
      const pedido = cocina.listo("pedido-am-0416");
      expect(pedido.etapa).toBe("listo_para_entregar");
      expect(pedidoDb("pedido-am-0416").estado).toBe("listo_para_recoger");
    });

    it("marcar listo: el delivery sigue en_cocina con listoEnCocinaEn", () => {
      cocina.listo("pedido-am-0417");
      const pedido = pedidoDb("pedido-am-0417");
      expect(pedido.estado).toBe("en_cocina");
      expect(pedido.listoEnCocinaEn).not.toBeNull();
      expect(cocina.pedidos({}).find(({ codigo }) => codigo === "AM-0417")?.etapa).toBe(
        "listo_para_entregar",
      );
    });

    it("rechaza acciones fuera de orden con 409 TRANSICION_INVALIDA", () => {
      expect(error(() => cocina.listo("pedido-am-0419"))).toMatchObject({
        estado: 409,
        codigo: "TRANSICION_INVALIDA",
      });
      expect(error(() => cocina.empezar("pedido-am-0417"))).toMatchObject({ estado: 409 });
      expect(error(() => cocina.listo("pedido-am-0415"))).toMatchObject({ estado: 409 });
    });

    it("no ve pedidos sin pago confirmado, entregados ni en camino (404)", () => {
      for (const id of ["pedido-am-0421", "pedido-am-0420", "pedido-am-0413", "pedido-am-0411"]) {
        expect(error(() => cocina.empezar(id))).toMatchObject({ estado: 404 });
        expect(error(() => cocina.etiqueta(id))).toMatchObject({ estado: 404 });
      }
      expect(error(() => cocina.empezar("../x"))).toMatchObject({ estado: 422 });
    });

    it("la etiqueta trae dirección y referencia pero ningún dato de pago", () => {
      const etiqueta = cocina.etiqueta("pedido-am-0415");
      expect(esquemaEtiquetaDto.safeParse(etiqueta).success).toBe(true);
      expect(etiqueta).toMatchObject({
        codigo: "AM-0415",
        direccion: "Av. Sáenz Peña 321, Chiclayo",
        referencia: "Edificio azul, piso 2",
      });
      expect(JSON.stringify(etiqueta).toLowerCase()).not.toContain("monto");
    });

    it("un pedido pagado que llega desde Pagos aparece en «por preparar»", () => {
      expect(cocina.pedidos({}).some(({ codigo }) => codigo === "AM-0421")).toBe(false);
      servidorMock.sesion.cerrar();
      ingresarComo("administrador@ambrosia.com");
      servidorMock.pagos.confirmar("pedido-am-0421");
      ingresarComo(correo);
      const nuevo = cocina.pedidos({}).find(({ codigo }) => codigo === "AM-0421");
      expect(nuevo?.etapa).toBe("por_preparar");
    });
  });
});
