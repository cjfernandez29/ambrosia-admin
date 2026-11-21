import { describe, expect, it } from "vitest";
import { ESTADOS_ERROR_API, ErrorApi, crearErrorApi, esErrorApi, esquemaErrorApiDto } from "@/api";

describe("ErrorApi", () => {
  it("crearErrorApi usa el estado HTTP de cada código", () => {
    expect(crearErrorApi("NO_AUTENTICADO", "x").estado).toBe(401);
    expect(crearErrorApi("CREDENCIALES_INVALIDAS", "x").estado).toBe(401);
    expect(crearErrorApi("SIN_PERMISO", "x").estado).toBe(403);
    expect(crearErrorApi("USUARIO_INACTIVO", "x").estado).toBe(403);
    expect(crearErrorApi("NO_ENCONTRADO", "x").estado).toBe(404);
    expect(crearErrorApi("CONFLICTO", "x").estado).toBe(409);
    expect(crearErrorApi("VALIDACION", "x").estado).toBe(422);
    expect(crearErrorApi("REGLA_NEGOCIO", "x").estado).toBe(422);
    expect(crearErrorApi("DEMASIADOS_INTENTOS", "x").estado).toBe(429);
    expect(crearErrorApi("INTERNO", "x").estado).toBe(500);
  });

  it("todos los estados son códigos HTTP de error", () => {
    for (const estado of Object.values(ESTADOS_ERROR_API)) {
      expect(estado).toBeGreaterThanOrEqual(400);
      expect(estado).toBeLessThan(600);
    }
  });

  it("aDto devuelve un cuerpo válido y copia los campos", () => {
    const error = crearErrorApi("DEMASIADOS_INTENTOS", "Espera", { reintentarEn: "luego" });
    const dto = error.aDto();
    expect(esquemaErrorApiDto.parse(dto)).toEqual({
      estado: 429,
      codigo: "DEMASIADOS_INTENTOS",
      mensaje: "Espera",
      campos: { reintentarEn: "luego" },
    });
    expect(Object.isFrozen(error.campos)).toBe(true);
  });

  it("sin campos el DTO no los incluye", () => {
    expect(crearErrorApi("INTERNO", "caído").aDto()).toEqual({
      estado: 500,
      codigo: "INTERNO",
      mensaje: "caído",
    });
  });

  it("esErrorApi distingue los errores de la API", () => {
    expect(esErrorApi(new ErrorApi({ estado: 500, codigo: "INTERNO", mensaje: "x" }))).toBe(true);
    expect(esErrorApi(new Error("x"))).toBe(false);
    expect(esErrorApi({ estado: 500 })).toBe(false);
  });
});
