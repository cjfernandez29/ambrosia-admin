import { describe, expect, it } from "vitest";
import { calcularIniciales } from "@/shared/utils/initials";

describe("calcularIniciales", () => {
  it.each([
    ["Carlos Ramírez", "CR"],
    ["carlos ramírez torres", "CR"],
    ["Carlos", "C"],
    ["Ángel Ñuñez", "ÁÑ"],
    ["  Carlos    Ramírez  ", "CR"],
    ["", "?"],
    ["   ", "?"],
  ])("%j → %s", (nombre, esperado) => {
    expect(calcularIniciales(nombre)).toBe(esperado);
  });
});
