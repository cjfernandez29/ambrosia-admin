import { z } from "zod";
import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";
import { crearAlmacenamientoValidado } from "@/shared/infraestructura/local-storage";
import { esquemaSesion, estaVigente, type Sesion } from "../../dominio/sesion";

export const CLAVE_SESION = "ambrosia-admin:sesion:v1";

const VERSION_SESION = 1;

interface EstadoPersistido {
  sesion: Sesion | null;
}

export interface EstadoSesion extends EstadoPersistido {
  hidratada: boolean;
  cerradaPorUsuario: boolean;
  guardar(sesion: Sesion): void;
  limpiar(opciones?: { porUsuario?: boolean }): void;
}

const esquemaPersistido = z.object({
  state: z.object({ sesion: esquemaSesion.nullable() }),
  version: z.literal(VERSION_SESION),
});

const almacen = crearAlmacenamientoValidado(CLAVE_SESION, esquemaPersistido);

const almacenamientoSesion: PersistStorage<EstadoPersistido> = {
  getItem() {
    const guardado = almacen.leer();
    const sesion = guardado?.state.sesion;
    if (!guardado || !sesion) return guardado;
    if (estaVigente(sesion, new Date())) return guardado;
    almacen.borrar();
    return null;
  },
  setItem(_nombre, valor) {
    almacen.guardar({ state: { sesion: valor.state.sesion }, version: VERSION_SESION });
  },
  removeItem() {
    almacen.borrar();
  },
};

export const useSesionStore = create<EstadoSesion>()(
  persist(
    (set) => ({
      sesion: null,
      hidratada: false,
      cerradaPorUsuario: false,
      guardar: (sesion) => set({ sesion, cerradaPorUsuario: false }),
      limpiar: (opciones) =>
        set({ sesion: null, cerradaPorUsuario: opciones?.porUsuario ?? false }),
    }),
    {
      name: CLAVE_SESION,
      version: VERSION_SESION,
      storage: almacenamientoSesion,
      partialize: (estado) => ({ sesion: estado.sesion }),
      onRehydrateStorage: () => () => {
        useSesionStore.setState({ hidratada: true });
      },
      skipHydration: true,
    },
  ),
);

export function hidratarSesion(): void {
  if (useSesionStore.persist.hasHydrated()) return;
  void useSesionStore.persist.rehydrate();
}
