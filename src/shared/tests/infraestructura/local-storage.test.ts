import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { crearAlmacenamientoValidado } from "@/shared/infraestructura/local-storage";

const esquema = z.object({ nombre: z.string(), version: z.literal(1) });
const CLAVE = "ambrosia:prueba:v1";

describe("crearAlmacenamientoValidado", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("guarda y lee un valor válido", () => {
    const almacen = crearAlmacenamientoValidado(CLAVE, esquema);
    almacen.guardar({ nombre: "Carlos", version: 1 });
    expect(almacen.leer()).toEqual({ nombre: "Carlos", version: 1 });
  });

  it("devuelve null si no hay nada guardado", () => {
    expect(crearAlmacenamientoValidado(CLAVE, esquema).leer()).toBeNull();
  });

  it("descarta y borra un JSON roto", () => {
    localStorage.setItem(CLAVE, "{roto");
    expect(crearAlmacenamientoValidado(CLAVE, esquema).leer()).toBeNull();
    expect(localStorage.getItem(CLAVE)).toBeNull();
  });

  it("descarta y borra lo que no cumple el esquema", () => {
    localStorage.setItem(CLAVE, JSON.stringify({ nombre: "Carlos", version: 2, rol: "admin" }));
    expect(crearAlmacenamientoValidado(CLAVE, esquema).leer()).toBeNull();
    expect(localStorage.getItem(CLAVE)).toBeNull();
  });

  it("borra el valor", () => {
    const almacen = crearAlmacenamientoValidado(CLAVE, esquema);
    almacen.guardar({ nombre: "Carlos", version: 1 });
    almacen.borrar();
    expect(almacen.leer()).toBeNull();
  });

  it("no rompe si localStorage lanza errores", () => {
    vi.spyOn(localStorage, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new Error("cuota llena");
    });
    vi.spyOn(localStorage, "removeItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    const almacen = crearAlmacenamientoValidado(CLAVE, esquema);
    expect(() => almacen.guardar({ nombre: "Carlos", version: 1 })).not.toThrow();
    expect(almacen.leer()).toBeNull();
    expect(() => almacen.borrar()).not.toThrow();
  });
});
