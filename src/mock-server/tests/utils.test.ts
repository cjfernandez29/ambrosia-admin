import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { esErrorApi, esquemaId } from "@/api";
import { ahora, clonar, fijarAhora, generarId, validarEntrada } from "@/mock-server/utils";

function capturar(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error("no lanzó");
}

describe("clonar", () => {
  it("devuelve una copia profunda", () => {
    const original = { usuario: { nombre: "Ana" }, fechas: [new Date(0)] };
    const copia = clonar(original);
    copia.usuario.nombre = "Otra";
    expect(original.usuario.nombre).toBe("Ana");
    expect(copia.fechas[0]).toEqual(new Date(0));
    expect(copia.fechas[0]).not.toBe(original.fechas[0]);
  });
});

describe("generarId", () => {
  it("usa el prefijo y cumple esquemaId", () => {
    const id = generarId("usuario");
    expect(id).toMatch(/^usuario-[0-9a-f]{8}$/);
    expect(esquemaId.safeParse(id).success).toBe(true);
  });

  it("genera ids distintos", () => {
    expect(new Set(Array.from({ length: 200 }, () => generarId("pedido"))).size).toBe(200);
  });

  it("rechaza prefijos inválidos", () => {
    expect(() => generarId("")).toThrow();
    expect(() => generarId("Pedido")).toThrow();
    expect(() => generarId("pedido_1")).toThrow();
  });
});

describe("validarEntrada", () => {
  const esquema = z.object({
    nombre: z.string().min(1, "El nombre es obligatorio"),
    direccion: z.object({ calle: z.string().min(3, "Calle muy corta") }),
  });

  it("devuelve los datos validados", () => {
    expect(validarEntrada(esquema, { nombre: "Ana", direccion: { calle: "Av. Balta" } })).toEqual({
      nombre: "Ana",
      direccion: { calle: "Av. Balta" },
    });
  });

  it("lanza ErrorApi 422 VALIDACION con un mensaje por campo", () => {
    const error = capturar(() =>
      validarEntrada(esquema, { nombre: "", direccion: { calle: "x" } }),
    );
    expect(esErrorApi(error)).toBe(true);
    if (!esErrorApi(error)) return;
    expect(error.estado).toBe(422);
    expect(error.codigo).toBe("VALIDACION");
    expect(error.campos).toEqual({
      nombre: "El nombre es obligatorio",
      "direccion.calle": "Calle muy corta",
    });
  });

  it("guarda solo el primer mensaje de cada campo y usa _raiz sin campo", () => {
    const doble = z.object({ codigo: z.string().min(3, "Corto").regex(/^\d+$/, "Solo números") });
    expect(
      (capturar(() => validarEntrada(doble, { codigo: "a" })) as { campos: unknown }).campos,
    ).toEqual({
      codigo: "Corto",
    });
    const error = capturar(() => validarEntrada(esquema, "texto"));
    expect(esErrorApi(error) && Object.keys(error.campos ?? {})).toEqual(["_raiz"]);
  });
});

describe("ahora y fijarAhora", () => {
  afterEach(() => fijarAhora(null));

  it("usa la fecha real por defecto", () => {
    const antes = Date.now();
    const valor = ahora().getTime();
    expect(valor).toBeGreaterThanOrEqual(antes);
    expect(valor).toBeLessThanOrEqual(Date.now());
  });

  it("devuelve la fecha fijada como copia y vuelve a la real al liberar", () => {
    const fija = new Date("2026-11-21T10:30:00-05:00");
    fijarAhora(fija);
    fija.setFullYear(2000);
    ahora().setFullYear(1999);
    expect(ahora().toISOString()).toBe("2026-11-21T15:30:00.000Z");
    fijarAhora(null);
    expect(ahora().getFullYear()).toBeGreaterThan(2000);
  });
});
