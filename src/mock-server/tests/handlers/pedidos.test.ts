import { beforeEach, describe, expect, it } from "vitest";
import {
  ETAPAS_PEDIDO,
  esErrorApi,
  esquemaContadoresPorEtapaDto,
  esquemaPedidoAdminDto,
} from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import {
  calcularEtapa,
  puedeCambiarA,
  siguientesEstados,
} from "@/mock-server/reglas/estados-pedido";
import { fijarAhora } from "@/mock-server/utils";

const pedidos = servidorMock.pedidos;
const HOY = "2026-11-21";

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

describe("reglas de estados del pedido", () => {
  const base = { tipoEntrega: "delivery", listoEnCocinaEn: null } as const;

  it("calcula la etapa según CEREBRO §12.1", () => {
    const etapa = (
      estado: Parameters<typeof calcularEtapa>[0]["estado"],
      pago: "por_confirmar" | "confirmado" | "rechazado",
      listoEnCocinaEn: string | null = null,
    ) => calcularEtapa({ estado, pago: { estado: pago }, listoEnCocinaEn });
    expect(etapa("recibido", "por_confirmar")).toBe("pago_por_confirmar");
    expect(etapa("recibido", "rechazado")).toBe("pago_rechazado");
    expect(etapa("recibido", "confirmado")).toBe("por_preparar");
    expect(etapa("en_cocina", "confirmado")).toBe("en_cocina");
    expect(etapa("en_cocina", "confirmado", "2026-11-21T13:00:00-05:00")).toBe(
      "listo_para_entregar",
    );
    expect(etapa("listo_para_recoger", "confirmado")).toBe("listo_para_entregar");
    expect(etapa("en_camino", "confirmado")).toBe("en_camino");
    expect(etapa("entregado", "confirmado")).toBe("entregado");
  });

  it("solo se avanza con el pago confirmado y por la secuencia de cada tipo de entrega", () => {
    const con = (
      estado: Parameters<typeof siguientesEstados>[0]["estado"],
      pago: "por_confirmar" | "confirmado" | "rechazado",
      tipoEntrega: "delivery" | "recojo" = "delivery",
    ) => siguientesEstados({ ...base, estado, tipoEntrega, pago: { estado: pago } });
    expect(con("recibido", "por_confirmar")).toEqual([]);
    expect(con("recibido", "rechazado")).toEqual([]);
    expect(con("recibido", "confirmado")).toEqual(["en_cocina"]);
    expect(con("en_cocina", "confirmado", "recojo")).toEqual(["listo_para_recoger"]);
    expect(con("en_cocina", "confirmado", "delivery")).toEqual([]);
    expect(con("listo_para_recoger", "confirmado", "recojo")).toEqual(["entregado"]);
    expect(con("en_camino", "confirmado")).toEqual(["entregado"]);
    expect(con("entregado", "confirmado")).toEqual([]);
    expect(
      puedeCambiarA({ ...base, estado: "recibido", pago: { estado: "confirmado" } }, "entregado"),
    ).toBe(false);
  });
});

describe("handlerPedidos", () => {
  beforeEach(() => {
    localStorage.clear();
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    reiniciarServidorMock();
  });

  it("sin sesión responde 401 y cocinero o repartidor 403", () => {
    expect(error(() => pedidos.listar({}))).toMatchObject({ estado: 401 });
    for (const correo of ["cocinero@ambrosia.com", "repartidor1@ambrosia.com"]) {
      ingresarComo(correo);
      expect(error(() => pedidos.listar({}))).toMatchObject({ estado: 403, codigo: "SIN_PERMISO" });
      expect(error(() => pedidos.obtener("pedido-am-0421"))).toMatchObject({ estado: 403 });
      expect(
        error(() => pedidos.cambiarEstado("pedido-am-0419", { estado: "en_cocina" })),
      ).toMatchObject({
        estado: 403,
      });
      expect(error(() => pedidos.contadoresPorEstado({}))).toMatchObject({ estado: 403 });
    }
  });

  describe("como administrador", () => {
    beforeEach(() => ingresarComo("administrador@ambrosia.com"));

    it("lista los pedidos del día, del código más nuevo al más viejo", () => {
      const pagina = pedidos.listar({ pagina: 1, tamano: 50 });
      expect(pagina.total).toBe(14);
      expect(pagina.items.every((p) => esquemaPedidoAdminDto.safeParse(p).success)).toBe(true);
      const codigos = pagina.items.map(({ codigo }) => codigo);
      expect(codigos).toEqual([...codigos].sort().reverse());
      expect(pagina.items.every(({ dia }) => dia === HOY)).toBe(true);
    });

    it("no expone datos internos del pago", () => {
      const pedido = pedidos.obtener("pedido-am-0420");
      expect(Object.keys(pedido.pago).sort()).toEqual([
        "capturaUrl",
        "estado",
        "metodo",
        "montoCentimos",
        "numeroOperacion",
      ]);
    });

    it("filtra por etapa, por búsqueda y por día", () => {
      expect(pedidos.listar({ estado: "pago_por_confirmar" }).total).toBe(3);
      expect(pedidos.listar({ estado: "listo_para_entregar" }).total).toBe(2);
      expect(pedidos.listar({ q: "am-0413" }).items).toHaveLength(1);
      expect(pedidos.listar({ q: "RAMIREZ" }).total).toBe(2);
      expect(pedidos.listar({ dia: "2026-11-20" }).total).toBe(0);
      expect(pedidos.listar({ pagina: 2, tamano: 10 }).items).toHaveLength(4);
    });

    it("rechaza consultas inválidas con 422", () => {
      expect(error(() => pedidos.listar({ estado: "inventado" }))).toMatchObject({ estado: 422 });
      expect(error(() => pedidos.listar({ dia: "hoy" }))).toMatchObject({ estado: 422 });
      expect(error(() => pedidos.listar({ pagina: -1 }))).toMatchObject({ estado: 422 });
    });

    it("el detalle trae el pedido o responde 404 / 422", () => {
      const pedido = pedidos.obtener("pedido-am-0421");
      expect(pedido).toMatchObject({ codigo: "AM-0421", tipoEntrega: "delivery" });
      expect(pedido.alergias).toEqual(["Maní"]);
      expect(error(() => pedidos.obtener("no-existe"))).toMatchObject({ estado: 404 });
      expect(error(() => pedidos.obtener("../x"))).toMatchObject({ estado: 422 });
    });

    it("cuenta los pedidos por etapa", () => {
      const contadores = pedidos.contadoresPorEstado({});
      expect(esquemaContadoresPorEtapaDto.safeParse(contadores).success).toBe(true);
      expect(contadores.total).toBe(14);
      expect(contadores.porEtapa.map(({ etapa }) => etapa)).toEqual([...ETAPAS_PEDIDO]);
      expect(contadores.porEtapa.reduce((suma, { cantidad }) => suma + cantidad, 0)).toBe(14);
      expect(contadores.porEtapa.find(({ etapa }) => etapa === "pago_rechazado")?.cantidad).toBe(1);
    });

    it("avanza un pedido con el pago confirmado y guarda quién lo hizo", () => {
      const actualizado = pedidos.cambiarEstado("pedido-am-0419", { estado: "en_cocina" });
      expect(actualizado.estado).toBe("en_cocina");
      expect(actualizado.historialEstados.at(-1)).toMatchObject({
        estado: "en_cocina",
        usuarioId: "usuario-administrador",
      });
      expect(pedidos.obtener("pedido-am-0419").estado).toBe("en_cocina");
    });

    it("rechaza saltos y pagos sin confirmar con 409 TRANSICION_INVALIDA", () => {
      expect(
        error(() => pedidos.cambiarEstado("pedido-am-0421", { estado: "en_cocina" })),
      ).toMatchObject({
        estado: 409,
        codigo: "TRANSICION_INVALIDA",
      });
      expect(
        error(() => pedidos.cambiarEstado("pedido-am-0420", { estado: "en_cocina" })),
      ).toMatchObject({
        estado: 409,
      });
      expect(
        error(() => pedidos.cambiarEstado("pedido-am-0419", { estado: "entregado" })),
      ).toMatchObject({
        estado: 409,
      });
      expect(
        error(() => pedidos.cambiarEstado("pedido-am-0410", { estado: "en_cocina" })),
      ).toMatchObject({
        estado: 409,
      });
      expect(
        error(() => pedidos.cambiarEstado("pedido-am-0417", { estado: "en_camino" })),
      ).toMatchObject({
        estado: 409,
      });
    });

    it("sigue la secuencia del recojo hasta entregado", () => {
      pedidos.cambiarEstado("pedido-am-0416", { estado: "listo_para_recoger" });
      const entregado = pedidos.cambiarEstado("pedido-am-0416", { estado: "entregado" });
      expect(entregado.estado).toBe("entregado");
      expect(entregado.historialEstados.map(({ estado }) => estado)).toEqual([
        "recibido",
        "en_cocina",
        "listo_para_recoger",
        "entregado",
      ]);
    });

    it("valida la entrada del cambio de estado", () => {
      expect(
        error(() => pedidos.cambiarEstado("pedido-am-0419", { estado: "volando" })),
      ).toMatchObject({
        estado: 422,
      });
      expect(
        error(() => pedidos.cambiarEstado("no-existe", { estado: "en_cocina" })),
      ).toMatchObject({
        estado: 404,
      });
    });
  });
});
