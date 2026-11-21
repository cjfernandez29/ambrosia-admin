import { vi } from "vitest";

const matchMediaOriginal = window.matchMedia;

export function simularAncho(ancho: number): void {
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

export function restaurarAncho(): void {
  window.matchMedia = matchMediaOriginal;
}
