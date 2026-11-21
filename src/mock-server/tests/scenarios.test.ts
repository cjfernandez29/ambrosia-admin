import { afterEach, describe, expect, it } from "vitest";
import { NOMBRES_ESCENARIO_MOCK } from "@/shared/config/env";
import { esquemaDb } from "@/mock-server/db";
import { ESCENARIOS } from "@/mock-server/scenarios";
import { USUARIOS_EQUIPO_DEMO } from "@/mock-server/seed";
import { fijarAhora } from "@/mock-server/utils";

describe("ESCENARIOS", () => {
  afterEach(() => fijarAhora(null));

  it("tiene un escenario por cada nombre del entorno", () => {
    expect(Object.keys(ESCENARIOS).sort()).toEqual([...NOMBRES_ESCENARIO_MOCK].sort());
  });

  it.each(NOMBRES_ESCENARIO_MOCK)(
    "el escenario %s cumple esquemaDb y empieza sin sesión",
    (nombre) => {
      const db = esquemaDb.parse(ESCENARIOS[nombre]());
      expect(db.escenario).toBe(nombre);
      expect(db.sesion).toBeNull();
      expect(db.intentosIngreso).toEqual({});
    },
  );

  it("demo trae al equipo completo, sin contraseñas, con la fecha de creación", () => {
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    const db = ESCENARIOS.demo();
    expect(db.usuariosEquipo.map(({ correo, rol }) => [correo, rol])).toEqual([
      ["administrador@ambrosia.com", "administrador"],
      ["cocinero@ambrosia.com", "cocinero"],
      ["repartidor1@ambrosia.com", "repartidor"],
      ["repartidor2@ambrosia.com", "repartidor"],
      ["repartidor3@ambrosia.com", "repartidor"],
    ]);
    for (const usuario of db.usuariosEquipo) {
      expect(usuario).not.toHaveProperty("contrasena");
      expect(usuario.activo).toBe(true);
      expect(usuario.creadoEn).toBe("2026-11-21T15:00:00.000Z");
    }
  });

  it("cada llamada devuelve una base nueva y la semilla está congelada", () => {
    const primera = ESCENARIOS.demo();
    primera.usuariosEquipo[0]!.nombre = "Mutado";
    expect(ESCENARIOS.demo().usuariosEquipo[0]?.nombre).toBe("Ana Castillo");
    expect(Object.isFrozen(USUARIOS_EQUIPO_DEMO)).toBe(true);
  });
});
