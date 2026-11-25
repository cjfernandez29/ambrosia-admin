import { describe, expect, it } from "vitest";
import {
  esquemaFranjas,
  esquemaHorarioPedidos,
  esquemaMetodosPago,
  esquemaPuntosRecojo,
  esquemaZonas,
  horarioDeFranjaNueva,
} from "../../dominio/configuracion";

const horario = { horaInicio: "08:00", horaFin: "11:00", entregaInmediataMin: "35-45" };

describe("esquemaHorarioPedidos", () => {
  it("acepta un horario válido", () => {
    expect(esquemaHorarioPedidos.safeParse(horario).success).toBe(true);
  });

  it.each([
    ["fin igual al inicio", { ...horario, horaFin: "08:00" }],
    ["fin antes del inicio", { ...horario, horaFin: "07:00" }],
    ["hora inválida", { ...horario, horaInicio: "25:00" }],
    ["tiempo desconocido", { ...horario, entregaInmediataMin: "10-20" }],
  ])("rechaza %s", (_caso, entrada) => {
    expect(esquemaHorarioPedidos.safeParse(entrada).success).toBe(false);
  });
});

describe("esquemaFranjas", () => {
  const franja = { id: "franja-1", inicio: "12:00", fin: "12:30", activa: true };

  it("exige al menos una franja activa", () => {
    expect(esquemaFranjas.safeParse([franja]).success).toBe(true);
    expect(esquemaFranjas.safeParse([{ ...franja, activa: false }]).success).toBe(false);
    expect(esquemaFranjas.safeParse([]).success).toBe(false);
  });

  it("exige que cada franja termine después de empezar", () => {
    const resultado = esquemaFranjas.safeParse([{ ...franja, fin: "12:00" }]);
    expect(resultado.error?.issues[0]?.path).toEqual([0, "fin"]);
  });

  it("acepta franjas nuevas sin id y rechaza horarios repetidos", () => {
    const nueva = { inicio: "12:30", fin: "13:00", activa: true };
    expect(esquemaFranjas.safeParse([franja, nueva]).success).toBe(true);
    expect(
      esquemaFranjas.safeParse([franja, { inicio: "12:00", fin: "12:30", activa: false }]).success,
    ).toBe(false);
  });

  it("rechaza una franja nueva sin horas", () => {
    expect(esquemaFranjas.safeParse([{ inicio: "", fin: "", activa: true }]).success).toBe(false);
  });
});

describe("esquemaZonas", () => {
  const zona = { id: "zona-1", nombre: "Chiclayo", costoCentimos: 500, activa: true };

  it("acepta costos entre 0 y 5000 céntimos", () => {
    expect(esquemaZonas.safeParse([zona]).success).toBe(true);
    expect(esquemaZonas.safeParse([{ ...zona, costoCentimos: 0 }]).success).toBe(true);
    expect(esquemaZonas.safeParse([{ ...zona, costoCentimos: 5001 }]).success).toBe(false);
    expect(esquemaZonas.safeParse([{ ...zona, costoCentimos: -1 }]).success).toBe(false);
    expect(esquemaZonas.safeParse([{ ...zona, costoCentimos: null }]).success).toBe(false);
  });

  it("acepta zonas nuevas y rechaza nombres repetidos o vacíos", () => {
    const nueva = { nombre: "Lambayeque", costoCentimos: 800, activa: true };
    expect(esquemaZonas.safeParse([zona, nueva]).success).toBe(true);
    expect(esquemaZonas.safeParse([zona, { ...nueva, nombre: " chiclayo " }]).success).toBe(false);
    expect(esquemaZonas.safeParse([{ ...nueva, nombre: "" }]).success).toBe(false);
    expect(esquemaZonas.safeParse([]).success).toBe(false);
  });
});

describe("esquemaPuntosRecojo", () => {
  const punto = { id: "recojo-1", nombre: "Local", direccion: "Av. Balta 123", estado: "activo" };

  it("acepta puntos nuevos con nombre, dirección y estado", () => {
    const nuevo = { nombre: "Mercado", direccion: "Calle 7", estado: "proximamente" };
    expect(esquemaPuntosRecojo.safeParse([punto, nuevo]).success).toBe(true);
  });

  it.each([
    ["sin puntos", []],
    ["sin dirección", [{ ...punto, direccion: "" }]],
    ["estado desconocido", [{ ...punto, estado: "cerrado" }]],
    ["nombres repetidos", [punto, { ...punto, id: "recojo-2" }]],
  ])("rechaza %s", (_caso, entrada) => {
    expect(esquemaPuntosRecojo.safeParse(entrada).success).toBe(false);
  });
});

describe("esquemaMetodosPago", () => {
  const metodo = { id: "yape", nombre: "Yape", nota: "", activo: true };

  it("exige al menos un método activo", () => {
    expect(esquemaMetodosPago.safeParse([metodo]).success).toBe(true);
    expect(esquemaMetodosPago.safeParse([{ ...metodo, activo: false }]).success).toBe(false);
  });

  it("acepta métodos nuevos sin id y rechaza nombres repetidos", () => {
    const nuevo = { nombre: "Tunki", nota: "Con captura.", activo: true };
    expect(esquemaMetodosPago.safeParse([metodo, nuevo]).success).toBe(true);
    expect(esquemaMetodosPago.safeParse([metodo, { ...nuevo, nombre: "YAPE" }]).success).toBe(
      false,
    );
  });
});

describe("horarioDeFranjaNueva", () => {
  it("empieza donde termina la última franja y dura 30 minutos", () => {
    expect(horarioDeFranjaNueva([{ fin: "13:00" }, { fin: "14:30" }])).toEqual({
      inicio: "14:30",
      fin: "15:00",
    });
  });

  it("propone 12:00 – 12:30 si no hay franjas válidas", () => {
    expect(horarioDeFranjaNueva([])).toEqual({ inicio: "12:00", fin: "12:30" });
    expect(horarioDeFranjaNueva([{ fin: "" }])).toEqual({ inicio: "12:00", fin: "12:30" });
  });

  it("deja las horas vacías si pasaría de medianoche", () => {
    expect(horarioDeFranjaNueva([{ fin: "23:45" }])).toEqual({ inicio: "", fin: "" });
  });
});
