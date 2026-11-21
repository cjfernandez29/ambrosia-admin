import { describe, expect, it } from "vitest";
import {
  conErroresDeDominio,
  conErroresDeDominioAsync,
} from "@/shared/infraestructura/con-errores-de-dominio";
import {
  ErrorAplicacion,
  ErrorConflicto,
  ErrorNoAutenticado,
  ErrorNoEncontrado,
  ErrorSinPermiso,
  ErrorValidacion,
} from "@/shared/infraestructura/errors";

function errorConForma(estado: number, codigo: string, campos?: Record<string, string>) {
  return Object.assign(new Error(`mensaje ${codigo}`), { estado, codigo, campos });
}

function capturar(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error("no lanzó");
}

function lanzar(error: unknown): () => never {
  return () => {
    throw error;
  };
}

describe("conErroresDeDominio", () => {
  it("devuelve el resultado cuando no hay error", () => {
    expect(conErroresDeDominio(() => 42)).toBe(42);
  });

  it.each([
    [401, "NO_AUTENTICADO", ErrorNoAutenticado],
    [404, "NO_ENCONTRADO", ErrorNoEncontrado],
    [409, "CONFLICTO", ErrorConflicto],
    [422, "VALIDACION", ErrorValidacion],
    [500, "INTERNO", ErrorAplicacion],
  ])("traduce el estado %i a su error de dominio", (estado, codigo, Clase) => {
    const original = errorConForma(estado, codigo);
    const error = capturar(() => conErroresDeDominio(lanzar(original))) as ErrorAplicacion;
    expect(error).toBeInstanceOf(Clase);
    expect(error.codigo).toBe(codigo);
    expect(error.message).toBe(`mensaje ${codigo}`);
    expect(error.cause).toBe(original);
  });

  it("conserva campos y código de negocio en los 422", () => {
    const original = errorConForma(422, "REGLA_NEGOCIO", { plato: "Contiene lechuga" });
    const error = capturar(() => conErroresDeDominio(lanzar(original))) as ErrorValidacion;
    expect(error).toBeInstanceOf(ErrorValidacion);
    expect(error.codigo).toBe("REGLA_NEGOCIO");
    expect(error.campos).toEqual({ plato: "Contiene lechuga" });
  });

  it("traduce 403 SIN_PERMISO a ErrorSinPermiso", () => {
    const error = capturar(() => conErroresDeDominio(lanzar(errorConForma(403, "SIN_PERMISO"))));
    expect(error).toBeInstanceOf(ErrorSinPermiso);
  });

  it.each([
    [401, "CREDENCIALES_INVALIDAS"],
    [403, "USUARIO_INACTIVO"],
  ])("un %i con código propio (%s) no es un error de sesión", (estado, codigo) => {
    const error = capturar(() =>
      conErroresDeDominio(lanzar(errorConForma(estado, codigo))),
    ) as ErrorAplicacion;
    expect(error).not.toBeInstanceOf(ErrorNoAutenticado);
    expect(error).not.toBeInstanceOf(ErrorSinPermiso);
    expect(error.codigo).toBe(codigo);
  });

  it("conserva los campos en los errores que no son 422", () => {
    const original = errorConForma(429, "DEMASIADOS_INTENTOS", { reintentarEn: "x" });
    const error = capturar(() => conErroresDeDominio(lanzar(original))) as ErrorAplicacion;
    expect(error.codigo).toBe("DEMASIADOS_INTENTOS");
    expect(error.campos).toEqual({ reintentarEn: "x" });
  });

  it("deja pasar sin cambio lo que no es error de API", () => {
    const originales = [
      new TypeError("x"),
      new ErrorNoEncontrado("x"),
      Object.assign(new Error("x"), { estado: "404", codigo: 1 }),
      "texto",
    ];
    for (const original of originales) {
      expect(capturar(() => conErroresDeDominio(lanzar(original)))).toBe(original);
    }
  });
});

describe("conErroresDeDominioAsync", () => {
  it("devuelve el resultado de la promesa", async () => {
    await expect(conErroresDeDominioAsync(async () => "ok")).resolves.toBe("ok");
  });

  it("traduce los rechazos", async () => {
    await expect(
      conErroresDeDominioAsync(async () => lanzar(errorConForma(409, "CONFLICTO"))()),
    ).rejects.toBeInstanceOf(ErrorConflicto);
  });
});
