import { describe, expect, it } from "vitest";
import {
  formatearHora12,
  claveDiaLima,
  esMismoDiaEnLima,
  estaAntesDeHoraLimite,
  formatearFechaLarga,
  horaClienteIso,
  ahoraEnLima,
  claveMesLima,
  desplazarMes,
  diaSemanaCorto,
  formatearMesAnio,
  formatearDiaConAnio,
  formatearFechaHora,
  formatearHoraLima,
  numeroDelDia,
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
    expect(esMismoDiaEnLima(nocheEnLima, sabado7NoviembreMediodiaLima)).toBe(true);

    const madrugadaDelOcho = new Date("2026-11-08T05:30:00Z");
    expect(claveDiaLima(madrugadaDelOcho)).toBe("2026-11-08");
    expect(esMismoDiaEnLima(madrugadaDelOcho, sabado7NoviembreMediodiaLima)).toBe(false);
  });

  it("controla la hora límite de pedidos (18:00 Lima)", () => {
    expect(estaAntesDeHoraLimite(new Date("2026-11-07T22:59:00Z"), "18:00")).toBe(true);
    expect(estaAntesDeHoraLimite(new Date("2026-11-07T23:00:00Z"), "18:00")).toBe(false);
    expect(() => estaAntesDeHoraLimite(sabado7NoviembreMediodiaLima, "6pm")).toThrow();
  });

  it("entrega la hora del cliente en ISO con zona de Lima", () => {
    expect(horaClienteIso(sabado7NoviembreMediodiaLima)).toBe("2026-11-07T12:00:00-05:00");
    expect(horaClienteIso()).toMatch(/-05:00$/);
  });

  it("da el momento actual en la zona de Lima", () => {
    expect(ahoraEnLima().timeZone).toBe("America/Lima");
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

describe("meses y días de Lima", () => {
  it("claveMesLima usa el mes de Lima, no el de UTC", () => {
    expect(claveMesLima(new Date("2026-12-01T03:00:00Z"))).toBe("2026-11");
    expect(claveMesLima(sabado7NoviembreMediodiaLima)).toBe("2026-11");
  });

  it("desplazarMes cruza años en ambos sentidos", () => {
    expect(desplazarMes("2026-11", -1)).toBe("2026-10");
    expect(desplazarMes("2026-01", -1)).toBe("2025-12");
    expect(desplazarMes("2026-12", 1)).toBe("2027-01");
    expect(desplazarMes("2026-11", 0)).toBe("2026-11");
    expect(() => desplazarMes("2026-13", 1)).toThrow();
  });

  it("formatearMesAnio da «Noviembre 2026»", () => {
    expect(formatearMesAnio("2026-11")).toBe("Noviembre 2026");
    expect(formatearMesAnio("2027-01")).toBe("Enero 2027");
    expect(() => formatearMesAnio("noviembre")).toThrow();
  });

  it("día de la semana corto y número del día", () => {
    expect(diaSemanaCorto("2026-11-07")).toBe("sáb");
    expect(diaSemanaCorto("2026-11-09")).toBe("lun");
    expect(diaSemanaCorto("2026-11-11")).toBe("mié");
    expect(numeroDelDia("2026-11-07")).toBe(7);
    expect(() => numeroDelDia("2026-11-32")).toThrow();
  });
});

describe("fechas con año y hora", () => {
  it("formatearDiaConAnio", () => {
    expect(formatearDiaConAnio("2026-11-30")).toBe("Lunes 30 de noviembre de 2026");
  });

  it("formatearFechaHora usa la hora de Lima", () => {
    expect(formatearFechaHora(new Date("2026-11-09T15:05:00Z"))).toBe(
      "Lunes 9 de noviembre de 2026, 10:05 a. m.",
    );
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
