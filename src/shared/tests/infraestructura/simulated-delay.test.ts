import { afterEach, describe, expect, it, vi } from "vitest";
import { esperar } from "@/shared/infraestructura/simulated-delay";

describe("esperar", () => {
  afterEach(() => vi.useRealTimers());

  it("espera los milisegundos indicados", async () => {
    vi.useFakeTimers();
    let terminado = false;
    const promesa = esperar(300).then(() => {
      terminado = true;
    });

    await vi.advanceTimersByTimeAsync(299);
    expect(terminado).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await promesa;
    expect(terminado).toBe(true);
  });

  it("resuelve al instante con 0 (valor por defecto en pruebas)", async () => {
    await expect(esperar()).resolves.toBeUndefined();
    await expect(esperar(0)).resolves.toBeUndefined();
  });
});
