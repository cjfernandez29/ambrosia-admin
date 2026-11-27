import { describe, expect, it } from "vitest";
import {
  formatearHora12,
  claveDiaLima,
  formatearFechaLarga,
  formatearHoraLima,
  esHoraValida,
  minutosDelDia,
  formatearRangoHoras,
  formatearFechaCorta,
} from "@/shared/utils/dates";

const sabado7NoviembreMediodiaLima = new Date("2026-11-07T17:00:00Z");

describe("fechas en hora de Lima", () => {
  it("formatea la fecha larga como el diseño", () => {
    expect(formatearFechaLarga(sabado7NoviembreMediodiaLima)).toBe("Sábado 7 de noviembre");
  });

  it("usa el día de Lima, no el de UTC", () => {
    const nocheEnLima = new Date("2026-11-08T04:30:00Z");
    expect(claveDiaLima(nocheEnLima)).toBe("2026-11-07");

    const madrugadaDelOcho = new Date("2026-11-08T05:30:00Z");
    expect(claveDiaLima(madrugadaDelOcho)).toBe("2026-11-08");
  });
});

describe("formatearHora12", () => {
  it.each([
    ["11:00", "11:00 a. m."],
    ["00:05", "12:05 a. m."],
    ["12:00", "12:00 p. m."],
    ["13:30", "1:30 p. m."],
  ])("%s → %s", (hora, esperado) => {
    expect(formatearHora12(hora)).toBe(esperado);
  });

  it("rechaza horas mal escritas", () => {
    expect(() => formatearHora12("7:00")).toThrow();
  });
});

describe("formatearHoraLima", () => {
  it("muestra la hora de Lima en formato de 12 horas", () => {
    expect(formatearHoraLima(new Date("2026-11-21T15:15:00Z"))).toBe("10:15 a. m.");
    expect(formatearHoraLima(new Date("2026-11-21T18:05:00Z"))).toBe("1:05 p. m.");
  });
});

describe("horas del día", () => {
  it("valida el formato HH:mm", () => {
    expect(esHoraValida("12:30")).toBe(true);
    expect(esHoraValida("24:00")).toBe(false);
    expect(esHoraValida("9:00")).toBe(false);
  });

  it("convierte la hora a minutos", () => {
    expect(minutosDelDia("00:00")).toBe(0);
    expect(minutosDelDia("13:30")).toBe(810);
    expect(() => minutosDelDia("x")).toThrow();
  });

  it("formatea el rango de una franja", () => {
    expect(formatearRangoHoras("12:00", "12:30")).toBe("12:00 – 12:30");
    expect(formatearRangoHoras("13:00", "13:30")).toBe("1:00 – 1:30");
    expect(formatearRangoHoras("00:00", "14:30")).toBe("12:00 – 2:30");
    expect(() => formatearRangoHoras("x", "13:00")).toThrow();
  });
});

describe("formatearFechaCorta", () => {
  it("muestra día, mes corto y año en hora de Lima", () => {
    expect(formatearFechaCorta(new Date("2026-10-15T14:10:00-05:00"))).toBe("15 oct 2026");
    expect(formatearFechaCorta(new Date("2026-11-08T04:30:00Z"))).toBe("7 nov 2026");
  });
});
