import { describe, expect, it } from "vitest";
import { formatearDecimal } from "@/shared/utils/numbers";

describe("formatearDecimal", () => {
  it.each([
    [26.4, "26.4"],
    [85.5, "85.5"],
    [85, "85"],
    [26.388, "26.4"],
    [0, "0"],
  ])("%s → %s", (valor, esperado) => {
    expect(formatearDecimal(valor)).toBe(esperado);
  });

  it("acepta otros decimales", () => {
    expect(formatearDecimal(1.256, 2)).toBe("1.26");
    expect(formatearDecimal(1.6, 0)).toBe("2");
  });

  it("rechaza valores no finitos o decimales inválidos", () => {
    expect(() => formatearDecimal(Number.NaN)).toThrow();
    expect(() => formatearDecimal(1, -1)).toThrow();
    expect(() => formatearDecimal(1, 1.5)).toThrow();
  });
});
