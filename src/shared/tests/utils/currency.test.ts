import { describe, expect, it } from "vitest";
import {
  centimosASoles,
  formatearPrecio,
  PRECIO_NO_DISPONIBLE,
  solesACentimos,
} from "@/shared/utils/currency";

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

describe("solesACentimos y centimosASoles", () => {
  it.each([
    ["5", 500],
    ["5.5", 550],
    ["6,00", 600],
    [" 17.90 ", 1790],
    ["0", 0],
  ])("convierte %s a %i céntimos", (texto, centimos) => {
    expect(solesACentimos(texto)).toBe(centimos);
  });

  it.each(["", "abc", "-1", "1.234", "1e3", "1,2,3"])("rechaza %j", (texto) => {
    expect(solesACentimos(texto)).toBeNull();
  });

  it("muestra los céntimos como soles con dos decimales", () => {
    expect(centimosASoles(1790)).toBe("17.90");
    expect(centimosASoles(5)).toBe("0.05");
  });
});
