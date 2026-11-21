import { vi } from "vitest";

export const navegacion = {
  replace: vi.fn<(ruta: string) => void>(),
  push: vi.fn<(ruta: string) => void>(),
  ruta: "/dashboard",
};

export function reiniciarNavegacion(ruta = "/dashboard", busqueda = "") {
  navegacion.replace.mockReset();
  navegacion.push.mockReset();
  navegacion.ruta = ruta;
  window.history.replaceState({}, "", `${ruta}${busqueda}`);
}

export const moduloNavegacionFalso = () => ({
  useRouter: () => ({ replace: navegacion.replace, push: navegacion.push, prefetch: vi.fn() }),
  usePathname: () => navegacion.ruta,
});
