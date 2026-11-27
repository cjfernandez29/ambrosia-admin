import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useMontadaAlAbrir } from "@/shared/hooks";

describe("useMontadaAlAbrir", () => {
  it("no monta mientras nunca se abrió", () => {
    const { result } = renderHook(() => useMontadaAlAbrir(false));
    expect(result.current).toBe(false);
  });

  it("monta al abrir y sigue montada al cerrar", () => {
    const { result, rerender } = renderHook(({ abierta }) => useMontadaAlAbrir(abierta), {
      initialProps: { abierta: false },
    });
    rerender({ abierta: true });
    expect(result.current).toBe(true);
    rerender({ abierta: false });
    expect(result.current).toBe(true);
  });

  it("empieza montada si ya viene abierta", () => {
    const { result } = renderHook(() => useMontadaAlAbrir(true));
    expect(result.current).toBe(true);
  });
});
