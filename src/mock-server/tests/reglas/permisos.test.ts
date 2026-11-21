import { afterEach, describe, expect, it } from "vitest";
import { esErrorApi } from "@/api";
import type { Db } from "@/mock-server/db";
import { exigirRol, exigirSesion } from "@/mock-server/reglas/permisos";
import { ESCENARIOS } from "@/mock-server/scenarios";
import { fijarAhora } from "@/mock-server/utils";

const AHORA = new Date("2026-11-21T15:00:00.000Z");

function conSesion(usuarioId: string, expiraEn = "2026-11-22T03:00:00.000Z"): Db {
  return {
    ...ESCENARIOS.demo(),
    sesion: { usuarioId, iniciadaEn: "2026-11-21T14:00:00.000Z", expiraEn },
  };
}

function codigoDe(fn: () => unknown): { estado: number; codigo: string } | null {
  try {
    fn();
  } catch (error) {
    if (esErrorApi(error)) return { estado: error.estado, codigo: error.codigo };
    throw error;
  }
  return null;
}

describe("exigirSesion", () => {
  afterEach(() => fijarAhora(null));

  it("sin sesión responde 401 NO_AUTENTICADO", () => {
    expect(codigoDe(() => exigirSesion(ESCENARIOS.demo()))).toEqual({
      estado: 401,
      codigo: "NO_AUTENTICADO",
    });
  });

  it("con la sesión vencida responde 401", () => {
    fijarAhora(AHORA);
    expect(
      codigoDe(() => exigirSesion(conSesion("usuario-cocinero", AHORA.toISOString())))?.estado,
    ).toBe(401);
  });

  it("si el usuario ya no existe o está inactivo responde 401", () => {
    fijarAhora(AHORA);
    expect(codigoDe(() => exigirSesion(conSesion("usuario-borrado")))?.estado).toBe(401);
    const db = conSesion("usuario-cocinero");
    db.usuariosEquipo = db.usuariosEquipo.map((u) =>
      u.id === "usuario-cocinero" ? { ...u, activo: false } : u,
    );
    expect(codigoDe(() => exigirSesion(db))?.estado).toBe(401);
  });

  it("con sesión vigente devuelve el usuario", () => {
    fijarAhora(AHORA);
    expect(exigirSesion(conSesion("usuario-cocinero")).nombre).toBe("Luis Mendoza");
  });
});

describe("exigirRol", () => {
  afterEach(() => fijarAhora(null));

  it("con el rol correcto devuelve el usuario", () => {
    fijarAhora(AHORA);
    expect(exigirRol(conSesion("usuario-cocinero"), ["administrador", "cocinero"]).rol).toBe(
      "cocinero",
    );
  });

  it("con otro rol responde 403 SIN_PERMISO", () => {
    fijarAhora(AHORA);
    expect(codigoDe(() => exigirRol(conSesion("usuario-repartidor-1"), ["administrador"]))).toEqual(
      {
        estado: 403,
        codigo: "SIN_PERMISO",
      },
    );
  });

  it("sin sesión responde 401 antes que 403", () => {
    expect(codigoDe(() => exigirRol(ESCENARIOS.demo(), ["administrador"]))?.estado).toBe(401);
  });
});
