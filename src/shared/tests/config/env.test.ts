import { describe, expect, it } from "vitest";
import { NOMBRES_ESCENARIO_MOCK, validarEnv } from "@/shared/config/env";

describe("validarEnv", () => {
  it("usa valores por defecto", () => {
    expect(validarEnv({})).toEqual({
      usarMocks: true,
      retrasoMockMs: 300,
      urlApi: undefined,
      escenarioMock: "demo",
    });
  });

  it("lee los valores dados", () => {
    expect(
      validarEnv({
        NEXT_PUBLIC_USAR_MOCKS: "false",
        NEXT_PUBLIC_RETRASO_MOCK_MS: "0",
        NEXT_PUBLIC_URL_API: "https://api.ambrosia.pe",
        NEXT_PUBLIC_ESCENARIO_MOCK: "demo",
      }),
    ).toEqual({
      usarMocks: false,
      retrasoMockMs: 0,
      urlApi: "https://api.ambrosia.pe",
      escenarioMock: "demo",
    });
  });

  it("acepta http solo para localhost", () => {
    expect(validarEnv({ NEXT_PUBLIC_URL_API: "http://localhost:4000" }).urlApi).toBe(
      "http://localhost:4000",
    );
    expect(() => validarEnv({ NEXT_PUBLIC_URL_API: "http://api.ambrosia.pe" })).toThrow();
  });

  it("trata una URL vacía como ausente", () => {
    expect(validarEnv({ NEXT_PUBLIC_URL_API: "  " }).urlApi).toBeUndefined();
  });

  it("exige URL_API cuando no se usan mocks", () => {
    expect(() => validarEnv({ NEXT_PUBLIC_USAR_MOCKS: "false" })).toThrow(/NEXT_PUBLIC_URL_API/);
  });

  it("rechaza retrasos fuera de rango y booleanos inválidos", () => {
    expect(() => validarEnv({ NEXT_PUBLIC_RETRASO_MOCK_MS: "9000" })).toThrow();
    expect(() => validarEnv({ NEXT_PUBLIC_RETRASO_MOCK_MS: "-1" })).toThrow();
    expect(() => validarEnv({ NEXT_PUBLIC_USAR_MOCKS: "si" })).toThrow();
  });

  it("usa el escenario demo cuando viene vacío y acepta cada escenario", () => {
    expect(validarEnv({ NEXT_PUBLIC_ESCENARIO_MOCK: "  " }).escenarioMock).toBe("demo");
    for (const escenario of NOMBRES_ESCENARIO_MOCK) {
      expect(validarEnv({ NEXT_PUBLIC_ESCENARIO_MOCK: escenario }).escenarioMock).toBe(escenario);
    }
  });

  it("rechaza un escenario inválido", () => {
    expect(() => validarEnv({ NEXT_PUBLIC_ESCENARIO_MOCK: "con-todo" })).toThrow(
      /Configuración inválida/,
    );
  });

  it("devuelve un objeto congelado", () => {
    expect(Object.isFrozen(validarEnv({}))).toBe(true);
  });
});
