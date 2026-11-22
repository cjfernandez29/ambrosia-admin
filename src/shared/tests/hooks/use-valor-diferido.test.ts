import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useValorDiferido } from "@/shared/hooks";

describe("useValorDiferido", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("devuelve el valor nuevo solo tras la espera", () => {
    const { result, rerender } = renderHook(({ valor }) => useValorDiferido(valor, 300), {
      initialProps: { valor: "a" },
    });
    expect(result.current).toBe("a");
    rerender({ valor: "b" });
    act(() => vi.advanceTimersByTime(299));
    expect(result.current).toBe("a");
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe("b");
  });

  it("reinicia la espera si el valor cambia de nuevo", () => {
    const { result, rerender } = renderHook(({ valor }) => useValorDiferido(valor, 300), {
      initialProps: { valor: 1 },
    });
    rerender({ valor: 2 });
    act(() => vi.advanceTimersByTime(200));
    rerender({ valor: 3 });
    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBe(1);
    act(() => vi.advanceTimersByTime(100));
    expect(result.current).toBe(3);
  });
});
