import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";

const esquema = z.object({ nombre: z.string().min(2, "Muy corto"), edad: z.number() });

describe("validarEntradaDeUsuario", () => {
  it("devuelve los datos válidos", () => {
    expect(validarEntradaDeUsuario(esquema, { nombre: "Ana", edad: 3 })).toEqual({
      nombre: "Ana",
      edad: 3,
    });
  });

  it("lanza ErrorValidacion con un mensaje por campo", () => {
    let error: unknown;
    try {
      validarEntradaDeUsuario(esquema, { nombre: "A", edad: "x" });
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(ErrorValidacion);
    expect((error as ErrorValidacion).campos).toMatchObject({ nombre: "Muy corto" });
    expect(Object.keys((error as ErrorValidacion).campos ?? {})).toContain("edad");
  });

  it("usa _raiz si el error no tiene campo", () => {
    let error: unknown;
    try {
      validarEntradaDeUsuario(z.string(), 3);
    } catch (e) {
      error = e;
    }
    expect((error as ErrorValidacion).campos).toHaveProperty("_raiz");
  });
});
