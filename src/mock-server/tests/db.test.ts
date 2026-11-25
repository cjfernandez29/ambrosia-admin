import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/mock-server/db";

const CLAVE = "ambrosia-admin:servidor-mock:v1";

async function cargarDb() {
  vi.resetModules();
  return import("@/mock-server/db");
}

async function cargarServidor() {
  vi.resetModules();
  return import("@/mock-server");
}

function forma(error: unknown) {
  const { name, estado, codigo } = error as { name?: string; estado?: number; codigo?: string };
  return { name, estado, codigo };
}

function leerPersistida(): Db | null {
  const crudo = localStorage.getItem(CLAVE);
  return crudo ? (JSON.parse(crudo) as Db) : null;
}

describe("db del servidor mock", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllEnvs());

  it("inicia con el escenario demo y lo persiste en su clave", async () => {
    const { leerDb } = await cargarDb();
    expect(leerDb().escenario).toBe("demo");
    expect(leerDb().usuariosEquipo).toHaveLength(5);
    expect(leerPersistida()?.escenario).toBe("demo");
  });

  it("nunca guarda contraseñas en localStorage", async () => {
    const { leerDb } = await cargarDb();
    leerDb();
    const crudo = localStorage.getItem(CLAVE) ?? "";
    expect(crudo).not.toContain("contrasena");
    expect(crudo).not.toContain("12345");
  });

  it("persiste lo escrito y lo relee tras recargar", async () => {
    const primera = await cargarDb();
    primera.escribirDb((db) => ({
      ...db,
      intentosIngreso: { "x@ambrosia.com": { fallos: 2, bloqueadoHasta: null } },
    }));
    const segunda = await cargarDb();
    expect(segunda.leerDb().intentosIngreso).toEqual({
      "x@ambrosia.com": { fallos: 2, bloqueadoHasta: null },
    });
  });

  it("completa intentosIngreso si una base antigua no lo trae", async () => {
    const primera = await cargarDb();
    primera.leerDb();
    const antigua: Partial<Db> = { ...(leerPersistida() as Db) };
    delete antigua.intentosIngreso;
    localStorage.setItem(CLAVE, JSON.stringify(antigua));
    const { leerDb } = await cargarDb();
    expect(leerDb().intentosIngreso).toEqual({});
  });

  it("recrea los pedidos de hoy si la base guardada solo tiene pedidos de otro día", async () => {
    const primera = await cargarDb();
    primera.leerDb();
    const antigua = leerPersistida() as Db;
    const ayer = "2020-01-01";
    localStorage.setItem(
      CLAVE,
      JSON.stringify({
        ...antigua,
        pedidos: antigua.pedidos.map((pedido) => ({ ...pedido, dia: ayer })),
      }),
    );
    const { leerDb } = await cargarDb();
    const pedidos = leerDb().pedidos;
    expect(pedidos.length).toBeGreaterThan(0);
    expect(pedidos.some(({ dia }) => dia !== ayer)).toBe(true);
    expect(new Set(pedidos.map(({ codigo }) => codigo)).size).toBe(pedidos.length);
  });

  it.each([
    ["JSON inválido", "{roto"],
    ["versión desconocida", JSON.stringify({ version: 2, escenario: "demo" })],
    ["escenario desconocido", JSON.stringify({ version: 1, escenario: "otro" })],
  ])("vuelve al escenario si lo guardado es %s", async (_caso, valor) => {
    localStorage.setItem(CLAVE, valor);
    const { leerDb } = await cargarDb();
    expect(leerDb().version).toBe(1);
    expect(leerDb().usuariosEquipo.map(({ correo }) => correo)).toContain(
      "administrador@ambrosia.com",
    );
  });

  it("escribirDb con datos inválidos lanza ErrorApi INTERNO y no guarda", async () => {
    const { escribirDb, leerDb } = await cargarDb();
    leerDb();
    const antes = localStorage.getItem(CLAVE);
    let error: unknown;
    try {
      escribirDb((db) => ({ ...db, sesion: { usuarioId: "X", iniciadaEn: "", expiraEn: "" } }));
    } catch (e) {
      error = e;
    }
    expect(forma(error)).toEqual({ name: "ErrorApi", estado: 500, codigo: "INTERNO" });
    expect(leerDb().sesion).toBeNull();
    expect(localStorage.getItem(CLAVE)).toBe(antes);
  });

  it("rechaza correos o ids de usuario duplicados", async () => {
    const { escribirDb } = await cargarDb();
    expect(() =>
      escribirDb((db) => ({
        ...db,
        usuariosEquipo: [...db.usuariosEquipo, { ...db.usuariosEquipo[0]!, id: "otro-id" }],
      })),
    ).toThrow();
  });

  it("leerDb y escribirDb devuelven copias", async () => {
    const { escribirDb, leerDb } = await cargarDb();
    const copia = leerDb();
    copia.usuariosEquipo[0]!.nombre = "Mutado";
    expect(leerDb().usuariosEquipo[0]?.nombre).toBe("Ana Castillo");
    const escrita = escribirDb((db) => db);
    escrita.usuariosEquipo[0]!.nombre = "Mutado";
    expect(leerDb().usuariosEquipo[0]?.nombre).toBe("Ana Castillo");
  });
});

describe("reiniciarServidorMock", () => {
  beforeEach(() => localStorage.clear());

  it("deja la base en el escenario demo y sobrevive a recargar", async () => {
    const servidor = await cargarServidor();
    servidor.servidorMock.sesion.iniciar({
      correo: "administrador@ambrosia.com",
      contrasena: "12345",
    });
    servidor.reiniciarServidorMock();
    expect(servidor.obtenerEscenarioActual()).toBe("demo");
    expect(() => servidor.servidorMock.sesion.obtener()).toThrow();
    const recargado = await cargarServidor();
    expect(recargado.obtenerEscenarioActual()).toBe("demo");
  });

  it("rechaza escenarios desconocidos con ErrorApi VALIDACION", async () => {
    const servidor = await cargarServidor();
    let error: unknown;
    try {
      servidor.reiniciarServidorMock("con-todo" as never);
    } catch (e) {
      error = e;
    }
    expect(forma(error)).toEqual({ name: "ErrorApi", estado: 422, codigo: "VALIDACION" });
  });

  it("expone los recursos del backend simulado", async () => {
    const { servidorMock } = await cargarServidor();
    expect(Object.keys(servidorMock)).toContain("sesion");
  });
});
