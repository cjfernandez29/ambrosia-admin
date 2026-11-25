import { useSyncExternalStore } from "react";
import { vi } from "vitest";

const estado = {
  ruta: "/pedidos-asignados",
  busqueda: "",
  parametros: new URLSearchParams(""),
  oyentes: new Set<() => void>(),
};

export const navegacion = {
  replace: vi.fn<(destino: string) => void>(),
};

function fijarBusqueda(busqueda: string) {
  estado.busqueda = busqueda;
  estado.parametros = new URLSearchParams(busqueda);
  estado.oyentes.forEach((oyente) => oyente());
}

export function reiniciarNavegacion(busqueda = "") {
  navegacion.replace.mockReset();
  estado.ruta = "/pedidos-asignados";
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
    push: vi.fn(),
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
