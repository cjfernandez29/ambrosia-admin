import { beforeEach, describe, expect, it } from "vitest";
import {
  esErrorApi,
  esquemaMisEntregasDto,
  esquemaPedidoListoDto,
  esquemaPedidosAsignadosDto,
} from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { escribirDb, leerDb } from "@/mock-server/db";
import { fijarAhora } from "@/mock-server/utils";

const entregas = servidorMock.entregas;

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

function pedidoDb(id: string) {
  const pedido = leerDb().pedidos.find((candidato) => candidato.id === id);
  if (!pedido) throw new Error("pedido inexistente");
  return pedido;
}

describe("handlerEntregas · administrador", () => {
  beforeEach(() => {
    localStorage.clear();
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    reiniciarServidorMock();
  });

  it("sin sesión responde 401 y cocinero o repartidor 403", () => {
    expect(error(() => entregas.listos())).toMatchObject({ estado: 401 });
    for (const correo of ["cocinero@ambrosia.com", "repartidor1@ambrosia.com"]) {
      ingresarComo(correo);
      expect(error(() => entregas.listos())).toMatchObject({ estado: 403, codigo: "SIN_PERMISO" });
      expect(error(() => entregas.repartidores({}))).toMatchObject({ estado: 403 });
      expect(error(() => entregas.entregaDirecta("pedido-am-0414"))).toMatchObject({ estado: 403 });
      expect(
        error(() => entregas.asignar("pedido-am-0415", { repartidorId: "usuario-repartidor-2" })),
      ).toMatchObject({ estado: 403 });
    }
  });

  describe("como administrador", () => {
    beforeEach(() => ingresarComo("administrador@ambrosia.com"));

    it("lista los pedidos que cocina terminó", () => {
      const listos = entregas.listos();
      expect(listos.map(({ codigo }) => codigo)).toEqual(["AM-0414", "AM-0415"]);
      expect(listos.every((p) => esquemaPedidoListoDto.safeParse(p).success)).toBe(true);
      expect(listos[1]).toMatchObject({
        direccion: "Av. Sáenz Peña 321, Chiclayo",
        nota: "Entregar en recepción.",
      });
    });

    it("lista solo repartidores y filtra por activos", () => {
      expect(entregas.repartidores({}).map(({ nombre }) => nombre)).toEqual([
        "Hugo Vega",
        "Jorge Ruiz",
        "Pedro Silva",
      ]);
      escribirDb((db) => ({
        ...db,
        usuariosEquipo: db.usuariosEquipo.map((u) =>
          u.id === "usuario-repartidor-3" ? { ...u, activo: false } : u,
        ),
      }));
      expect(entregas.repartidores({ activos: "true" }).map(({ nombre }) => nombre)).toEqual([
        "Jorge Ruiz",
        "Pedro Silva",
      ]);
      expect(entregas.repartidores({})).toHaveLength(3);
      expect(error(() => entregas.repartidores({ activos: "tal vez" }))).toMatchObject({
        estado: 422,
      });
    });

    it("la entrega directa marca el pedido como entregado y guarda quién", () => {
      expect(entregas.entregaDirecta("pedido-am-0414")).toEqual({
        id: "pedido-am-0414",
        codigo: "AM-0414",
        estado: "entregado",
      });
      expect(pedidoDb("pedido-am-0414").historialEstados.at(-1)).toMatchObject({
        estado: "entregado",
        usuarioId: "usuario-administrador",
      });
      expect(entregas.listos().map(({ codigo }) => codigo)).toEqual(["AM-0415"]);
      expect(error(() => entregas.entregaDirecta("pedido-am-0414"))).toMatchObject({
        estado: 409,
        codigo: "CONFLICTO",
      });
    });

    it("asignar pone el pedido en camino con el repartidor elegido", () => {
      const resultado = entregas.asignar("pedido-am-0415", {
        repartidorId: "usuario-repartidor-2",
      });
      expect(resultado.estado).toBe("en_camino");
      expect(pedidoDb("pedido-am-0415")).toMatchObject({
        estado: "en_camino",
        repartidor: { id: "usuario-repartidor-2", nombre: "Jorge Ruiz" },
      });
    });

    it("no asigna repartidores inexistentes, de otro rol o inactivos (422)", () => {
      for (const repartidorId of ["no-existe", "usuario-cocinero", "usuario-administrador"]) {
        expect(error(() => entregas.asignar("pedido-am-0415", { repartidorId }))).toMatchObject({
          estado: 422,
          codigo: "REGLA_NEGOCIO",
        });
      }
      escribirDb((db) => ({
        ...db,
        usuariosEquipo: db.usuariosEquipo.map((u) =>
          u.id === "usuario-repartidor-3" ? { ...u, activo: false } : u,
        ),
      }));
      expect(
        error(() => entregas.asignar("pedido-am-0415", { repartidorId: "usuario-repartidor-3" })),
      ).toMatchObject({ estado: 422 });
      expect(pedidoDb("pedido-am-0415").estado).toBe("en_cocina");
    });

    it("un pedido sin dirección no puede ir por delivery (422)", () => {
      expect(
        error(() => entregas.asignar("pedido-am-0414", { repartidorId: "usuario-repartidor-1" })),
      ).toMatchObject({ estado: 422, codigo: "REGLA_NEGOCIO" });
    });

    it("no asigna pedidos que ya no están listos (409) ni con datos inválidos", () => {
      entregas.asignar("pedido-am-0415", { repartidorId: "usuario-repartidor-1" });
      expect(
        error(() => entregas.asignar("pedido-am-0415", { repartidorId: "usuario-repartidor-2" })),
      ).toMatchObject({ estado: 409 });
      expect(
        error(() => entregas.asignar("pedido-am-0417", { repartidorId: "usuario-repartidor-2" })),
      ).toMatchObject({ estado: 409 });
      expect(error(() => entregas.asignar("pedido-am-0415", {}))).toMatchObject({ estado: 422 });
      expect(
        error(() => entregas.asignar("no-existe", { repartidorId: "usuario-repartidor-2" })),
      ).toMatchObject({ estado: 404 });
    });
  });
});

describe("handlerEntregas · repartidor", () => {
  beforeEach(() => {
    localStorage.clear();
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    reiniciarServidorMock();
  });

  it("sin sesión responde 401 y los demás roles 403", () => {
    expect(error(() => entregas.misEntregas({}))).toMatchObject({ estado: 401 });
    for (const correo of ["administrador@ambrosia.com", "cocinero@ambrosia.com"]) {
      ingresarComo(correo);
      expect(error(() => entregas.misEntregas({}))).toMatchObject({ estado: 403 });
      expect(error(() => entregas.marcarEntregado("pedido-am-0413"))).toMatchObject({
        estado: 403,
      });
    }
  });

  it("cada repartidor ve solo lo suyo", () => {
    ingresarComo("repartidor1@ambrosia.com");
    const mias = entregas.misEntregas({});
    expect(esquemaMisEntregasDto.safeParse(mias).success).toBe(true);
    expect(mias).toMatchObject({ porEntregar: 1, entregadosHoy: 1 });
    expect(mias.entregas.items.map(({ codigo }) => codigo)).toEqual(["AM-0413"]);
    expect(mias.entregas.items[0]?.cliente.telefono).toMatch(/^\+\d{6,15}$/);

    ingresarComo("repartidor2@ambrosia.com");
    expect(entregas.misEntregas({}).entregas.items.map(({ codigo }) => codigo)).toEqual([
      "AM-0412",
    ]);

    ingresarComo("repartidor3@ambrosia.com");
    expect(entregas.misEntregas({})).toMatchObject({
      porEntregar: 0,
      entregadosHoy: 0,
      entregas: { items: [], total: 0, pagina: 1, tamano: 10 },
    });
    expect(error(() => entregas.misEntregas({ dia: "ayer" }))).toMatchObject({ estado: 422 });
  });

  it("pagina las entregas sin cambiar los totales del día", () => {
    ingresarComo("repartidor1@ambrosia.com");
    const pagina = entregas.misEntregas({ pagina: 2, tamano: 1 });
    expect(pagina).toMatchObject({ porEntregar: 1, entregadosHoy: 1 });
    expect(pagina.entregas).toEqual({ items: [], total: 1, pagina: 2, tamano: 1 });
    expect(error(() => entregas.misEntregas({ tamano: 500 }))).toMatchObject({ estado: 422 });
  });

  it("marcar entregado funciona con un pedido propio en camino", () => {
    ingresarComo("repartidor1@ambrosia.com");
    expect(entregas.marcarEntregado("pedido-am-0413")).toMatchObject({ estado: "entregado" });
    expect(entregas.misEntregas({})).toMatchObject({ porEntregar: 0, entregadosHoy: 2 });
    expect(pedidoDb("pedido-am-0413").historialEstados.at(-1)).toMatchObject({
      estado: "entregado",
      usuarioId: "usuario-repartidor-1",
    });
    expect(error(() => entregas.marcarEntregado("pedido-am-0413"))).toMatchObject({
      estado: 409,
      codigo: "TRANSICION_INVALIDA",
    });
  });

  it("un pedido ajeno o inexistente responde 404 para no revelarlo", () => {
    ingresarComo("repartidor1@ambrosia.com");
    expect(error(() => entregas.marcarEntregado("pedido-am-0412"))).toMatchObject({ estado: 404 });
    expect(error(() => entregas.marcarEntregado("pedido-am-0415"))).toMatchObject({ estado: 404 });
    expect(error(() => entregas.marcarEntregado("no-existe"))).toMatchObject({ estado: 404 });
    expect(pedidoDb("pedido-am-0412").estado).toBe("en_camino");
  });

  it("al asignar un pedido, aparece en las entregas de ese repartidor", () => {
    ingresarComo("administrador@ambrosia.com");
    entregas.asignar("pedido-am-0415", { repartidorId: "usuario-repartidor-2" });
    ingresarComo("repartidor2@ambrosia.com");
    expect(entregas.misEntregas({}).entregas.items.map(({ codigo }) => codigo)).toEqual([
      "AM-0412",
      "AM-0415",
    ]);
    ingresarComo("repartidor1@ambrosia.com");
    expect(entregas.misEntregas({}).entregas.items.map(({ codigo }) => codigo)).toEqual([
      "AM-0413",
    ]);
  });
});

describe("handlerEntregas · pedidos asignados", () => {
  beforeEach(() => {
    localStorage.clear();
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    reiniciarServidorMock();
  });

  it("sin sesión responde 401 y cocinero o repartidor 403", () => {
    expect(error(() => entregas.asignados({}))).toMatchObject({ estado: 401 });
    for (const correo of ["cocinero@ambrosia.com", "repartidor1@ambrosia.com"]) {
      ingresarComo(correo);
      expect(error(() => entregas.asignados({}))).toMatchObject({
        estado: 403,
        codigo: "SIN_PERMISO",
      });
    }
  });

  describe("como administrador", () => {
    beforeEach(() => ingresarComo("administrador@ambrosia.com"));

    it("lista los pedidos del día con repartidor, del más reciente al más antiguo", () => {
      const respuesta = entregas.asignados({});
      expect(esquemaPedidosAsignadosDto.safeParse(respuesta).success).toBe(true);
      expect(respuesta.dia).toBe("2026-11-21");
      expect(
        respuesta.pedidos.items.map(({ codigo, repartidor, estado }) => [
          codigo,
          repartidor.nombre,
          estado,
        ]),
      ).toEqual([
        ["AM-0413", "Pedro Silva", "en_camino"],
        ["AM-0412", "Jorge Ruiz", "en_camino"],
        ["AM-0411", "Pedro Silva", "entregado"],
      ]);
      expect(respuesta).toMatchObject({ enCamino: 2, entregados: 1 });
      expect(respuesta.pedidos.items[0]).toMatchObject({
        direccion: "Calle Elías Aguirre 702, Chiclayo",
        asignadoEn: "2026-11-21T13:54:00.000Z",
        entregadoEn: null,
      });
      expect(respuesta.pedidos.items[2]?.entregadoEn).toBe("2026-11-21T13:41:00.000Z");
    });

    it("resume cada repartidor activo aunque no tenga pedidos", () => {
      expect(entregas.asignados({}).repartidores).toEqual([
        { id: "usuario-repartidor-3", nombre: "Hugo Vega", enCamino: 0, entregados: 0 },
        { id: "usuario-repartidor-2", nombre: "Jorge Ruiz", enCamino: 1, entregados: 0 },
        { id: "usuario-repartidor-1", nombre: "Pedro Silva", enCamino: 1, entregados: 1 },
      ]);
    });

    it("filtra por repartidor sin cambiar el resumen de todos", () => {
      const respuesta = entregas.asignados({ repartidorId: "usuario-repartidor-1" });
      expect(respuesta.pedidos.items.map(({ codigo }) => codigo)).toEqual(["AM-0413", "AM-0411"]);
      expect(respuesta).toMatchObject({ enCamino: 1, entregados: 1 });
      expect(respuesta.repartidores).toHaveLength(3);
      expect(entregas.asignados({ repartidorId: "usuario-repartidor-3" }).pedidos.items).toEqual(
        [],
      );
    });

    it("oculta al repartidor inactivo sin pedidos y mantiene al que sí tiene", () => {
      escribirDb((db) => ({
        ...db,
        usuariosEquipo: db.usuariosEquipo.map((usuario) =>
          usuario.rol === "repartidor" ? { ...usuario, activo: false } : usuario,
        ),
      }));
      expect(entregas.asignados({}).repartidores.map(({ nombre }) => nombre)).toEqual([
        "Jorge Ruiz",
        "Pedro Silva",
      ]);
    });

    it("una asignación nueva aparece primero y en camino", () => {
      entregas.asignar("pedido-am-0415", { repartidorId: "usuario-repartidor-3" });
      const [primero] = entregas.asignados({}).pedidos.items;
      expect(primero).toMatchObject({
        codigo: "AM-0415",
        repartidor: { id: "usuario-repartidor-3", nombre: "Hugo Vega" },
        estado: "en_camino",
        asignadoEn: "2026-11-21T15:00:00.000Z",
      });
    });

    it("pagina los pedidos y mantiene totales y resumen de todo el día", () => {
      const primera = entregas.asignados({ pagina: 1, tamano: 2 });
      const segunda = entregas.asignados({ pagina: 2, tamano: 2 });
      expect(primera.pedidos).toMatchObject({ total: 3, pagina: 1, tamano: 2 });
      expect(primera.pedidos.items).toHaveLength(2);
      expect(segunda.pedidos.items.map(({ codigo }) => codigo)).toEqual(["AM-0411"]);
      expect(segunda).toMatchObject({ enCamino: primera.enCamino, entregados: primera.entregados });
      expect(segunda.repartidores).toEqual(primera.repartidores);
      expect(error(() => entregas.asignados({ pagina: 0 }))).toMatchObject({ estado: 422 });
    });

    it("otro día no tiene asignados y una entrada inválida responde 422", () => {
      expect(entregas.asignados({ dia: "2026-11-20" }).pedidos.items).toEqual([]);
      expect(error(() => entregas.asignados({ repartidorId: "NO VALIDO" }))).toMatchObject({
        estado: 422,
      });
    });
  });
});
