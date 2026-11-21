import { ThemeProvider } from "@mui/material/styles";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDispositivo } from "@/shared/hooks";
import { temaClaro } from "@/styles";

const matchMediaOriginal = window.matchMedia;

function simularAncho(ancho: number) {
  window.matchMedia = vi.fn((consulta: string) => {
    const minimo = /min-width:\s*([\d.]+)px/.exec(consulta);
    return {
      matches: minimo ? ancho >= Number(minimo[1]) : false,
      media: consulta,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    } satisfies MediaQueryList;
  });
}

function Envoltorio({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={temaClaro}>{children}</ThemeProvider>;
}

describe("useDispositivo", () => {
  afterEach(() => {
    window.matchMedia = matchMediaOriginal;
  });

  it.each([
    [375, "movil"],
    [767, "movil"],
    [768, "tablet"],
    [1199, "tablet"],
    [1200, "escritorio"],
    [1280, "escritorio"],
    [1535, "escritorio"],
    [1536, "escritorioAmplio"],
    [1920, "escritorioAmplio"],
  ])("a %i px es %s", (ancho, esperado) => {
    simularAncho(ancho);
    const { result } = renderHook(() => useDispositivo(), { wrapper: Envoltorio });
    expect(result.current).toBe(esperado);
  });
});
