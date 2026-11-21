import { describe, expect, it } from "vitest";
import {
  DURACION_BLOQUEO_MS,
  MAXIMO_FALLOS_INGRESO,
  bloqueoVigente,
  registrarFallo,
} from "@/mock-server/reglas/intentos-ingreso";

const MOMENTO = new Date("2026-11-21T15:00:00.000Z");

describe("registrarFallo", () => {
  it("cuenta los fallos sin bloquear hasta el quinto", () => {
    let intento = registrarFallo(undefined, MOMENTO);
    for (let i = 2; i < MAXIMO_FALLOS_INGRESO; i += 1) intento = registrarFallo(intento, MOMENTO);
    expect(intento).toEqual({ fallos: 4, bloqueadoHasta: null });
    const quinto = registrarFallo(intento, MOMENTO);
    expect(quinto).toEqual({
      fallos: 5,
      bloqueadoHasta: new Date(MOMENTO.getTime() + DURACION_BLOQUEO_MS).toISOString(),
    });
  });

  it("tras un bloqueo vencido empieza a contar desde cero", () => {
    expect(
      registrarFallo({ fallos: 5, bloqueadoHasta: "2026-11-21T14:00:00.000Z" }, MOMENTO),
    ).toEqual({ fallos: 1, bloqueadoHasta: null });
  });
});

describe("bloqueoVigente", () => {
  it("sin intento o sin bloqueo no hay bloqueo", () => {
    expect(bloqueoVigente(undefined, MOMENTO)).toBeNull();
    expect(bloqueoVigente({ fallos: 3, bloqueadoHasta: null }, MOMENTO)).toBeNull();
  });

  it("devuelve la fecha mientras el bloqueo no vence y null justo al vencer", () => {
    const hasta = new Date(MOMENTO.getTime() + 60_000);
    const intento = { fallos: 5, bloqueadoHasta: hasta.toISOString() };
    expect(bloqueoVigente(intento, MOMENTO)).toEqual(hasta);
    expect(bloqueoVigente(intento, hasta)).toBeNull();
  });
});
