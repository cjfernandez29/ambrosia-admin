import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { esErrorApi, esquemaSesionDto } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { escribirDb, leerDb } from "@/mock-server/db";
import { DURACION_SESION_MS } from "@/mock-server/handlers/sesion";
import { DURACION_BLOQUEO_MS } from "@/mock-server/reglas/intentos-ingreso";
import { fijarAhora } from "@/mock-server/utils";

const AHORA = new Date("2026-11-21T15:00:00.000Z");
const sesion = servidorMock.sesion;

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (esErrorApi(e)) return { estado: e.estado, codigo: e.codigo, campos: e.campos };
    throw e;
  }
  throw new Error("no lanzó");
}

function fallar(correo: string, veces: number) {
  return Array.from({ length: veces }, () =>
    error(() => sesion.iniciar({ correo, contrasena: "mala" })),
  );
}

describe("handlerSesion", () => {
  beforeEach(() => {
    localStorage.clear();
    fijarAhora(AHORA);
    reiniciarServidorMock();
  });
  afterEach(() => fijarAhora(null));

  it.each([
    ["administrador@ambrosia.com", "administrador", "Ana Castillo", "AC"],
    ["cocinero@ambrosia.com", "cocinero", "Luis Mendoza", "LM"],
    ["repartidor1@ambrosia.com", "repartidor", "Pedro Silva", "PS"],
    ["repartidor2@ambrosia.com", "repartidor", "Jorge Ruiz", "JR"],
    ["repartidor3@ambrosia.com", "repartidor", "Hugo Vega", "HV"],
  ])("%s entra con su rol", (correo, rol, nombre, iniciales) => {
    const respuesta = sesion.iniciar({ correo, contrasena: "12345" });
    expect(esquemaSesionDto.parse(respuesta)).toEqual(respuesta);
    expect(respuesta.usuario).toMatchObject({ correo, rol, nombre, iniciales });
    expect(respuesta.expiraEn).toBe(new Date(AHORA.getTime() + DURACION_SESION_MS).toISOString());
    expect(JSON.stringify(respuesta)).not.toContain("12345");
    expect(sesion.obtener()).toEqual(respuesta);
  });

  it("normaliza el correo (mayúsculas y espacios)", () => {
    expect(
      sesion.iniciar({ correo: "  COCINERO@ambrosia.com ", contrasena: "12345" }).usuario.rol,
    ).toBe("cocinero");
  });

  it("contraseña mala y correo inexistente responden el mismo 401 genérico", () => {
    const mala = error(() =>
      sesion.iniciar({ correo: "cocinero@ambrosia.com", contrasena: "54321" }),
    );
    const inexistente = error(() =>
      sesion.iniciar({ correo: "nadie@ambrosia.com", contrasena: "12345" }),
    );
    expect(mala).toEqual({ estado: 401, codigo: "CREDENCIALES_INVALIDAS", campos: undefined });
    expect(inexistente).toEqual(mala);
  });

  it("entrada inválida responde 422 y no cuenta como intento", () => {
    expect(error(() => sesion.iniciar({ correo: "x", contrasena: "" })).estado).toBe(422);
    expect(leerDb().intentosIngreso).toEqual({});
  });

  it("usuario inactivo con la contraseña correcta responde 403 USUARIO_INACTIVO", () => {
    escribirDb((db) => ({
      ...db,
      usuariosEquipo: db.usuariosEquipo.map((u) =>
        u.correo === "repartidor2@ambrosia.com" ? { ...u, activo: false } : u,
      ),
    }));
    expect(
      error(() => sesion.iniciar({ correo: "repartidor2@ambrosia.com", contrasena: "12345" })),
    ).toMatchObject({ estado: 403, codigo: "USUARIO_INACTIVO" });
    expect(
      error(() => sesion.iniciar({ correo: "repartidor2@ambrosia.com", contrasena: "mala" }))
        .codigo,
    ).toBe("CREDENCIALES_INVALIDAS");
  });

  it("bloquea en el 5.º fallo seguido con la hora de reintento", () => {
    const errores = fallar("cocinero@ambrosia.com", 5);
    expect(errores.slice(0, 4).map(({ codigo }) => codigo)).toEqual(
      Array(4).fill("CREDENCIALES_INVALIDAS"),
    );
    const reintentarEn = new Date(AHORA.getTime() + DURACION_BLOQUEO_MS).toISOString();
    expect(errores[4]).toEqual({
      estado: 429,
      codigo: "DEMASIADOS_INTENTOS",
      campos: { reintentarEn },
    });
    expect(
      error(() => sesion.iniciar({ correo: "cocinero@ambrosia.com", contrasena: "12345" })),
    ).toMatchObject({ estado: 429, campos: { reintentarEn } });
  });

  it("el bloqueo aplica también a correos que no existen", () => {
    expect(fallar("nadie@ambrosia.com", 5)[4]?.codigo).toBe("DEMASIADOS_INTENTOS");
  });

  it("el bloqueo es por correo: otro correo sigue entrando", () => {
    fallar("cocinero@ambrosia.com", 5);
    expect(
      sesion.iniciar({ correo: "administrador@ambrosia.com", contrasena: "12345" }).usuario.rol,
    ).toBe("administrador");
  });

  it("se desbloquea a los 15 minutos", () => {
    fallar("cocinero@ambrosia.com", 5);
    fijarAhora(new Date(AHORA.getTime() + DURACION_BLOQUEO_MS - 1));
    expect(
      error(() => sesion.iniciar({ correo: "cocinero@ambrosia.com", contrasena: "12345" })).estado,
    ).toBe(429);
    fijarAhora(new Date(AHORA.getTime() + DURACION_BLOQUEO_MS));
    expect(
      sesion.iniciar({ correo: "cocinero@ambrosia.com", contrasena: "12345" }).usuario.rol,
    ).toBe("cocinero");
  });

  it("un ingreso correcto reinicia el contador de fallos", () => {
    fallar("cocinero@ambrosia.com", 4);
    sesion.iniciar({ correo: "cocinero@ambrosia.com", contrasena: "12345" });
    expect(leerDb().intentosIngreso).toEqual({});
    expect(fallar("cocinero@ambrosia.com", 4).every(({ estado }) => estado === 401)).toBe(true);
  });

  it("obtener sin sesión o con la sesión vencida responde 401", () => {
    expect(error(() => sesion.obtener()).codigo).toBe("NO_AUTENTICADO");
    sesion.iniciar({ correo: "cocinero@ambrosia.com", contrasena: "12345" });
    fijarAhora(new Date(AHORA.getTime() + DURACION_SESION_MS));
    expect(error(() => sesion.obtener()).estado).toBe(401);
  });

  it("cerrar deja al servidor sin sesión", () => {
    sesion.iniciar({ correo: "cocinero@ambrosia.com", contrasena: "12345" });
    sesion.cerrar();
    expect(leerDb().sesion).toBeNull();
    expect(error(() => sesion.obtener()).estado).toBe(401);
  });
});
