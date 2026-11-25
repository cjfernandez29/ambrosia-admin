import { describe, expect, it } from "vitest";
import { nombreCorto } from "../../utils/short-name";

describe("nombreCorto", () => {
  it.each([
    ["", ""],
    ["  Ana  ", "Ana"],
    ["Ana Castillo", "Ana Castillo"],
    ["  Ana   Castillo ", "Ana Castillo"],
    ["Ana Castillo Ruiz", "Ana Castillo"],
    ["María José Pérez Gómez", "María Pérez"],
  ])("'%s' → '%s'", (nombre, esperado) => {
    expect(nombreCorto(nombre)).toBe(esperado);
  });
});
