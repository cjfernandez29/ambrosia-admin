import { describe, expect, it } from "vitest";
import { formatearPrecio, PRECIO_NO_DISPONIBLE } from "@/shared/utils/currency";

describe("formatearPrecio", () => {
  it("formatea céntimos como soles", () => {
    expect(formatearPrecio(1790)).toBe("S/ 17.90");
    expect(formatearPrecio(2290)).toBe("S/ 22.90");
    expect(formatearPrecio(500)).toBe("S/ 5.00");
    expect(formatearPrecio(5)).toBe("S/ 0.05");
    expect(formatearPrecio(0)).toBe("S/ 0.00");
  });

  it("rechaza decimales y negativos", () => {
    expect(() => formatearPrecio(17.9)).toThrow();
    expect(() => formatearPrecio(-100)).toThrow();
    expect(() => formatearPrecio(Number.NaN)).toThrow();
  });

  it("tiene el texto de precio no disponible del menú bloqueado", () => {
    expect(PRECIO_NO_DISPONIBLE).toBe("S/ —");
  });
});
