import { describe, expect, it, vi } from "vitest";
import { avisarNoAutenticado, escucharNoAutenticado } from "@/shared/infraestructura/auth-events";

describe("eventos de autenticación", () => {
  it("avisa a cada oyente hasta que se desuscribe", () => {
    const primero = vi.fn();
    const segundo = vi.fn();
    const quitarPrimero = escucharNoAutenticado(primero);
    const quitarSegundo = escucharNoAutenticado(segundo);
    avisarNoAutenticado();
    quitarPrimero();
    avisarNoAutenticado();
    quitarSegundo();
    avisarNoAutenticado();
    expect(primero).toHaveBeenCalledTimes(1);
    expect(segundo).toHaveBeenCalledTimes(2);
  });
});
