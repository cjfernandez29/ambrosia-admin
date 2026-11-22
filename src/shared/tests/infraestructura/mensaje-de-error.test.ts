import { describe, expect, it } from "vitest";
import { ErrorAplicacion, ErrorValidacion } from "@/shared/infraestructura/errors";
import { camposDeError, mensajeDeError } from "@/shared/infraestructura/mensaje-de-error";

describe("mensajeDeError", () => {
  it("sin error no hay mensaje", () => {
    expect(mensajeDeError(null, "x")).toBeNull();
  });

  it("usa el primer mensaje de campo de un error de validación", () => {
    const error = new ErrorValidacion("malo", { campos: { nombre: "Muy corto" } });
    expect(mensajeDeError(error, "x")).toBe("Muy corto");
  });

  it("usa el respaldo si la validación no trae campos", () => {
    expect(mensajeDeError(new ErrorValidacion("malo"), "respaldo")).toBe("respaldo");
  });

  it("muestra el mensaje de una regla de negocio", () => {
    expect(
      mensajeDeError(new ErrorValidacion("Regla rota", { codigo: "REGLA_NEGOCIO" }), "x"),
    ).toBe("Regla rota");
    expect(mensajeDeError(new ErrorAplicacion("REGLA_NEGOCIO", "Regla rota"), "x")).toBe(
      "Regla rota",
    );
  });

  it("cualquier otro error usa el respaldo", () => {
    expect(mensajeDeError(new Error("interno"), "respaldo")).toBe("respaldo");
  });
});

describe("camposDeError", () => {
  it("devuelve los campos o un objeto vacío", () => {
    expect(camposDeError(new ErrorValidacion("m", { campos: { a: "b" } }))).toEqual({ a: "b" });
    expect(camposDeError(new Error("x"))).toEqual({});
    expect(camposDeError(new ErrorAplicacion("X", "x"))).toEqual({});
  });
});
