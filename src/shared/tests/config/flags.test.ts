import { afterEach, describe, expect, it, vi } from "vitest";

async function leerUsarMocks(valor: string | undefined): Promise<boolean> {
  vi.stubEnv("NEXT_PUBLIC_USAR_MOCKS", valor);
  vi.resetModules();
  return (await import("@/shared/config/flags")).USAR_MOCKS;
}

describe("USAR_MOCKS", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("es verdadero salvo que la variable sea literalmente false", async () => {
    expect(await leerUsarMocks("true")).toBe(true);
    expect(await leerUsarMocks(undefined)).toBe(true);
  });

  it("es falso con NEXT_PUBLIC_USAR_MOCKS=false", async () => {
    expect(await leerUsarMocks("false")).toBe(false);
  });
});
