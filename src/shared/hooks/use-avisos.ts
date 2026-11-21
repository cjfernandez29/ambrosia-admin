"use client";

import { create } from "zustand";

export interface Aviso {
  id: number;
  texto: string;
}

interface EstadoAvisos {
  actual: Aviso | null;
  mostrar: (texto: string) => void;
  cerrar: () => void;
}

let siguienteId = 1;

export const useAvisos = create<EstadoAvisos>()((set) => ({
  actual: null,
  mostrar: (texto) => set({ actual: { id: siguienteId++, texto } }),
  cerrar: () => set({ actual: null }),
}));
