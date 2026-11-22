import { describe, expect, it } from "vitest";
import {
  esquemaFranjas,
  esquemaHorarioPedidos,
  esquemaMetodosPago,
  esquemaZonas,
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
    expect(esquemaFranjas.safeParse([{ ...franja, fin: "12:00" }]).success).toBe(false);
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
});

describe("esquemaMetodosPago", () => {
  const metodo = { id: "yape", nombre: "Yape", nota: "", activo: true };

  it("exige al menos un método activo", () => {
    expect(esquemaMetodosPago.safeParse([metodo]).success).toBe(true);
    expect(esquemaMetodosPago.safeParse([{ ...metodo, activo: false }]).success).toBe(false);
  });

  it("rechaza métodos desconocidos", () => {
    expect(esquemaMetodosPago.safeParse([{ ...metodo, id: "efectivo" }]).success).toBe(false);
  });
});
