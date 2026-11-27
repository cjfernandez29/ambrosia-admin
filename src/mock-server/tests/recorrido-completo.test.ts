import { beforeEach, describe, expect, it } from "vitest";
import { esErrorApi } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { leerDb } from "@/mock-server/db";
import { fijarAhora } from "@/mock-server/utils";

function ingresarComo(correo: string) {
  servidorMock.sesion.cerrar();
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (esErrorApi(e)) return { estado: e.estado, codigo: e.codigo };
    throw e;
  }
  throw new Error("no lanzó");
}

function etapaDe(id: string) {
  return leerDb().pedidos.find((pedido) => pedido.id === id)?.estado;
}

describe("recorrido completo de un pedido con los tres roles", () => {
  beforeEach(() => {
    localStorage.clear();
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    reiniciarServidorMock();
  });

  it("delivery: pago confirmado → cocina → listo → asignado → entregado", () => {
    ingresarComo("administrador@ambrosia.com");
    expect(servidorMock.dashboard.contadores().pagosPorConfirmar).toBe(3);
    expect(servidorMock.pagos.pendientes().items.map(({ codigo }) => codigo)).toContain("AM-0421");
    servidorMock.pagos.confirmar("pedido-am-0421");
    expect(servidorMock.dashboard.contadores().pagosPorConfirmar).toBe(2);

    ingresarComo("cocinero@ambrosia.com");
    expect(servidorMock.cocina.pedidos({}).find(({ codigo }) => codigo === "AM-0421")?.etapa).toBe(
      "por_preparar",
    );
    expect(servidorMock.dashboard.contadores()).toEqual({ porPreparar: 3 });
    servidorMock.cocina.empezar("pedido-am-0421");
    expect(servidorMock.cocina.pedidos({}).find(({ codigo }) => codigo === "AM-0421")?.etapa).toBe(
      "en_cocina",
    );
    const antesDeListo = servidorMock.produccion.obtener({}).porcionesPreparadas;
    servidorMock.cocina.listo("pedido-am-0421");
    expect(servidorMock.produccion.obtener({}).porcionesPreparadas).toBe(antesDeListo + 1);
    expect(servidorMock.cocina.etiqueta("pedido-am-0421")).toMatchObject({
      codigo: "AM-0421",
      direccion: "Av. Balta 1234, Chiclayo",
    });

    ingresarComo("administrador@ambrosia.com");
    expect(servidorMock.entregas.listos().map(({ codigo }) => codigo)).toContain("AM-0421");
    expect(servidorMock.dashboard.contadores().listos).toBe(3);
    servidorMock.entregas.asignar("pedido-am-0421", { repartidorId: "usuario-repartidor-3" });
    expect(etapaDe("pedido-am-0421")).toBe("en_camino");

    ingresarComo("repartidor3@ambrosia.com");
    const mias = servidorMock.entregas.misEntregas({});
    expect(mias.entregas.items.map(({ codigo }) => codigo)).toEqual(["AM-0421"]);
    ingresarComo("repartidor1@ambrosia.com");
    expect(
      servidorMock.entregas.misEntregas({}).entregas.items.map(({ codigo }) => codigo),
    ).not.toContain("AM-0421");
    expect(error(() => servidorMock.entregas.marcarEntregado("pedido-am-0421"))).toMatchObject({
      estado: 404,
    });
    ingresarComo("repartidor3@ambrosia.com");
    servidorMock.entregas.marcarEntregado("pedido-am-0421");

    ingresarComo("administrador@ambrosia.com");
    const pedido = servidorMock.pedidos.obtener("pedido-am-0421");
    expect(pedido).toMatchObject({
      estado: "entregado",
      repartidor: { id: "usuario-repartidor-3" },
    });
    expect(pedido.historialEstados.map(({ estado }) => estado)).toEqual([
      "recibido",
      "en_cocina",
      "en_camino",
      "entregado",
    ]);
    expect(pedido.historialEstados.map(({ usuarioId }) => usuarioId)).toEqual([
      null,
      "usuario-cocinero",
      "usuario-administrador",
      "usuario-repartidor-3",
    ]);
    const resumen = servidorMock.dashboard.resumen({});
    expect(resumen.entregados).toBe(3);
    expect(resumen.ventasCentimos).toBe(21400 + 2190);
  });

  it("recojo: pago confirmado → cocina → listo → entrega directa", () => {
    ingresarComo("administrador@ambrosia.com");
    servidorMock.pagos.confirmar("pedido-am-0422");
    ingresarComo("cocinero@ambrosia.com");
    servidorMock.cocina.empezar("pedido-am-0422");
    servidorMock.cocina.listo("pedido-am-0422");
    expect(etapaDe("pedido-am-0422")).toBe("listo_para_recoger");
    ingresarComo("administrador@ambrosia.com");
    servidorMock.entregas.entregaDirecta("pedido-am-0422");
    expect(etapaDe("pedido-am-0422")).toBe("entregado");
  });

  it("un pago rechazado nunca llega a cocina ni a producción", () => {
    ingresarComo("administrador@ambrosia.com");
    servidorMock.pagos.rechazar("pedido-am-0423", { motivo: "Monto distinto" });
    ingresarComo("cocinero@ambrosia.com");
    expect(servidorMock.cocina.pedidos({}).some(({ codigo }) => codigo === "AM-0423")).toBe(false);
    expect(error(() => servidorMock.cocina.empezar("pedido-am-0423"))).toMatchObject({
      estado: 404,
    });
    expect(servidorMock.produccion.obtener({}).porcionesAPreparar).toBe(10);
  });

  it("cada rol solo llega a lo suyo (403)", () => {
    ingresarComo("cocinero@ambrosia.com");
    expect(error(() => servidorMock.pagos.confirmar("pedido-am-0421"))).toMatchObject({
      estado: 403,
    });
    expect(error(() => servidorMock.pedidos.listar({}))).toMatchObject({ estado: 403 });
    expect(error(() => servidorMock.entregas.listos())).toMatchObject({ estado: 403 });
    expect(error(() => servidorMock.usuarios.listar({}))).toMatchObject({ estado: 403 });
    expect(error(() => servidorMock.configuracion.obtener())).toMatchObject({ estado: 403 });

    ingresarComo("repartidor1@ambrosia.com");
    expect(error(() => servidorMock.cocina.pedidos({}))).toMatchObject({ estado: 403 });
    expect(error(() => servidorMock.produccion.obtener({}))).toMatchObject({ estado: 403 });
    expect(error(() => servidorMock.clientes.listar({}))).toMatchObject({ estado: 403 });
    expect(error(() => servidorMock.platos.listar({}))).toMatchObject({ estado: 403 });
    expect(error(() => servidorMock.menuDelDia.obtener({}))).toMatchObject({ estado: 403 });
    expect(error(() => servidorMock.dashboard.resumen({}))).toMatchObject({ estado: 403 });

    ingresarComo("administrador@ambrosia.com");
    expect(error(() => servidorMock.entregas.misEntregas({}))).toMatchObject({ estado: 403 });
  });

  it("la base guardada nunca contiene contraseñas", () => {
    ingresarComo("administrador@ambrosia.com");
    servidorMock.usuarios.crear({
      nombre: "Marta Quispe",
      correo: "marta@ambrosia.com",
      contrasena: "contrasena-segura-1",
      rol: "cocinero",
    });
    const crudo = JSON.stringify(leerDb());
    expect(crudo).not.toContain("contrasena-segura-1");
    expect(crudo).not.toContain("12345");
    expect(localStorage.getItem("ambrosia-admin:servidor-mock:v1")).not.toContain(
      "contrasena-segura-1",
    );
  });
});
