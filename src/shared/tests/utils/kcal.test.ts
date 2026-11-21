import { describe, expect, it } from "vitest";
import { formatearKcal } from "@/shared/utils/kcal";

describe("formatearKcal", () => {
  it("usa coma de miles", () => {
    expect(formatearKcal(1664)).toBe("1,664");
    expect(formatearKcal(2488)).toBe("2,488");
    expect(formatearKcal(1234567)).toBe("1,234,567");
  });

  it("deja números chicos sin separador", () => {
    expect(formatearKcal(742)).toBe("742");
    expect(formatearKcal(0)).toBe("0");
  });

  it("redondea y respeta el signo", () => {
    expect(formatearKcal(741.6)).toBe("742");
    expect(formatearKcal(-1500)).toBe("-1,500");
  });

  it("rechaza valores no finitos", () => {
    expect(() => formatearKcal(Number.POSITIVE_INFINITY)).toThrow();
    expect(() => formatearKcal(Number.NaN)).toThrow();
  });
});
