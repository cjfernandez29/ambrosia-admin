import { useSyncExternalStore } from "react";
import { vi } from "vitest";

const estado = {
  ruta: "/pedidos",
  busqueda: "",
  parametros: new URLSearchParams(""),
  oyentes: new Set<() => void>(),
};

export const navegacion = {
  replace: vi.fn<(destino: string) => void>(),
  push: vi.fn<(destino: string) => void>(),
};

function notificar() {
  estado.oyentes.forEach((oyente) => oyente());
}

function fijarBusqueda(busqueda: string) {
  estado.busqueda = busqueda;
  estado.parametros = new URLSearchParams(busqueda);
  notificar();
}

export function reiniciarNavegacion(busqueda = "") {
  navegacion.replace.mockReset();
  navegacion.push.mockReset();
  estado.ruta = "/pedidos";
  fijarBusqueda(busqueda);
}

export function busquedaActual(): string {
  return estado.busqueda;
}

export const moduloNavegacionFalso = () => ({
  useRouter: () => ({
    replace: (destino: string) => {
      navegacion.replace(destino);
      const [ruta, busqueda = ""] = destino.split("?");
      estado.ruta = ruta ?? estado.ruta;
      fijarBusqueda(busqueda);
    },
    push: navegacion.push,
    prefetch: vi.fn(),
  }),
  usePathname: () => estado.ruta,
  useSearchParams: () => {
    useSyncExternalStore(
      (oyente) => {
        estado.oyentes.add(oyente);
        return () => estado.oyentes.delete(oyente);
      },
      () => estado.busqueda,
      () => estado.busqueda,
    );
    return estado.parametros;
  },
});
