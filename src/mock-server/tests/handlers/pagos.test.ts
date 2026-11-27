import { beforeEach, describe, expect, it } from "vitest";
import { esErrorApi, esquemaCapturaPagoDto, esquemaPaginaPagosPendientesDto } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { fijarAhora } from "@/mock-server/utils";

const pagos = servidorMock.pagos;
const AHORA = new Date("2026-11-21T15:00:00.000Z");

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

describe("handlerPagos", () => {
  beforeEach(() => {
    localStorage.clear();
    fijarAhora(AHORA);
    reiniciarServidorMock();
  });

  it("sin sesión responde 401 y los demás roles 403", () => {
    expect(error(() => pagos.pendientes())).toMatchObject({ estado: 401 });
    for (const correo of ["cocinero@ambrosia.com", "repartidor1@ambrosia.com"]) {
      ingresarComo(correo);
      expect(error(() => pagos.pendientes())).toMatchObject({ estado: 403, codigo: "SIN_PERMISO" });
      expect(error(() => pagos.confirmar("pedido-am-0421"))).toMatchObject({ estado: 403 });
      expect(error(() => pagos.rechazar("pedido-am-0421", {}))).toMatchObject({ estado: 403 });
      expect(error(() => pagos.confirmados({}))).toMatchObject({ estado: 403 });
      expect(error(() => pagos.captura("pedido-am-0421"))).toMatchObject({ estado: 403 });
    }
  });

  describe("como administrador", () => {
    beforeEach(() => ingresarComo("administrador@ambrosia.com"));

    it("lista solo los pagos por confirmar, del más antiguo al más nuevo, sin la captura", () => {
      const pagina = pagos.pendientes();
      expect(esquemaPaginaPagosPendientesDto.safeParse(pagina).success).toBe(true);
      expect(pagina.items.map(({ codigo }) => codigo)).toEqual(["AM-0421", "AM-0422", "AM-0423"]);
      expect(pagina.items[0]?.tieneCaptura).toBe(true);
      expect(JSON.stringify(pagina)).not.toContain("capturaUrl");
      expect(JSON.stringify(pagina)).not.toContain("resueltoPorId");
    });

    it("pagina los pendientes", () => {
      const primera = pagos.pendientes({ pagina: 1, tamano: 2 });
      expect(primera).toMatchObject({ total: 3, pagina: 1, tamano: 2 });
      expect(primera.items).toHaveLength(2);
      expect(
        pagos.pendientes({ pagina: 2, tamano: 2 }).items.map(({ codigo }) => codigo),
      ).toEqual(["AM-0423"]);
      expect(error(() => pagos.pendientes({ pagina: 0 }))).toMatchObject({ estado: 422 });
    });

    it("devuelve la captura de un pago por confirmar y 404 si ya se resolvió", () => {
      const captura = pagos.captura("pedido-am-0421");
      expect(esquemaCapturaPagoDto.safeParse(captura).success).toBe(true);
      expect(captura.capturaUrl).toMatch(/^data:image\/svg\+xml/);
      pagos.confirmar("pedido-am-0421");
      expect(error(() => pagos.captura("pedido-am-0421"))).toMatchObject({ estado: 404 });
      expect(error(() => pagos.captura("pedido-no-existe"))).toMatchObject({ estado: 404 });
    });

    it("confirmar deja el pedido en «por preparar», guarda quién y lo saca de pendientes", () => {
      const resultado = pagos.confirmar("pedido-am-0421");
      expect(resultado).toEqual({
        pedidoId: "pedido-am-0421",
        codigo: "AM-0421",
        estado: "confirmado",
      });
      expect(pagos.pendientes().items.map(({ codigo }) => codigo)).toEqual(["AM-0422", "AM-0423"]);
      const pedido = servidorMock.pedidos.obtener("pedido-am-0421");
      expect(pedido.pago.estado).toBe("confirmado");
      expect(pedido.estado).toBe("recibido");
      expect(
        servidorMock.pedidos
          .contadoresPorEstado({})
          .porEtapa.find((e) => e.etapa === "por_preparar")?.cantidad,
      ).toBe(3);
    });

    it("rechazar deja el pago rechazado y el pedido en recibido", () => {
      const resultado = pagos.rechazar("pedido-am-0422", { motivo: "  Monto distinto  " });
      expect(resultado.estado).toBe("rechazado");
      const pedido = servidorMock.pedidos.obtener("pedido-am-0422");
      expect(pedido).toMatchObject({ estado: "recibido", pago: { estado: "rechazado" } });
      expect(pagos.pendientes().items.map(({ codigo }) => codigo)).toEqual(["AM-0421", "AM-0423"]);
    });

    it("valida el motivo (máximo 200) y el id", () => {
      expect(
        error(() => pagos.rechazar("pedido-am-0422", { motivo: "x".repeat(201) })),
      ).toMatchObject({
        estado: 422,
      });
      expect(error(() => pagos.confirmar("../x"))).toMatchObject({ estado: 422 });
      expect(error(() => pagos.confirmar("no-existe"))).toMatchObject({ estado: 404 });
    });

    it("no resuelve dos veces el mismo pago (409)", () => {
      pagos.confirmar("pedido-am-0421");
      expect(error(() => pagos.confirmar("pedido-am-0421"))).toMatchObject({
        estado: 409,
        codigo: "CONFLICTO",
      });
      expect(error(() => pagos.rechazar("pedido-am-0421", {}))).toMatchObject({ estado: 409 });
    });

    it("no resuelve pagos de pedidos que ya avanzaron ni rechazados", () => {
      expect(error(() => pagos.confirmar("pedido-am-0419"))).toMatchObject({ estado: 409 });
      expect(error(() => pagos.confirmar("pedido-am-0420"))).toMatchObject({ estado: 409 });
    });

    it("lista los pagos confirmados del día, paginados", () => {
      const pagina = pagos.confirmados({ pagina: 1, tamano: 5 });
      expect(pagina).toMatchObject({ total: 10, pagina: 1, tamano: 5 });
      expect(pagina.items[0]).toMatchObject({ codigo: "AM-0419", metodo: "yape" });
      expect(pagos.confirmados({ dia: "2026-11-20" }).total).toBe(0);
      pagos.confirmar("pedido-am-0421");
      expect(pagos.confirmados({}).total).toBe(11);
      expect(error(() => pagos.confirmados({ dia: "ayer" }))).toMatchObject({ estado: 422 });
    });
  });
});
