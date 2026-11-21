import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  ENDPOINTS,
  PREFIJO_ADMIN,
  ROLES_EQUIPO,
  TAMANO_PAGINA_MAXIMO,
  esquemaCentimos,
  esquemaConsultaPagina,
  esquemaDiaIso,
  esquemaFechaIso,
  esquemaGramos,
  esquemaId,
  esquemaKcal,
  esquemaPaginaDe,
  esquemaRolEquipoDto,
} from "@/api";

describe("esquemas comunes", () => {
  it("esquemaId acepta minúsculas, números y guiones", () => {
    expect(esquemaId.safeParse("usuario-cocinero").success).toBe(true);
    expect(esquemaId.safeParse("Usuario").success).toBe(false);
    expect(esquemaId.safeParse("").success).toBe(false);
    expect(esquemaId.safeParse("a".repeat(65)).success).toBe(false);
  });

  it("fechas y días ISO", () => {
    expect(esquemaFechaIso.safeParse("2026-11-21T10:00:00-05:00").success).toBe(true);
    expect(esquemaFechaIso.safeParse("2026-11-21").success).toBe(false);
    expect(esquemaDiaIso.safeParse("2026-11-21").success).toBe(true);
    expect(esquemaDiaIso.safeParse("21/11/2026").success).toBe(false);
  });

  it("céntimos, kcal y gramos son enteros en su rango", () => {
    expect(esquemaCentimos.safeParse(1790).success).toBe(true);
    expect(esquemaCentimos.safeParse(17.9).success).toBe(false);
    expect(esquemaCentimos.safeParse(-1).success).toBe(false);
    expect(esquemaKcal.safeParse(967).success).toBe(true);
    expect(esquemaKcal.safeParse(10001).success).toBe(false);
    expect(esquemaGramos.safeParse(0).success).toBe(true);
    expect(esquemaGramos.safeParse(5000).success).toBe(true);
    expect(esquemaGramos.safeParse(5001).success).toBe(false);
    expect(esquemaGramos.safeParse(12.5).success).toBe(false);
  });

  it("roles del equipo", () => {
    expect(ROLES_EQUIPO).toEqual(["administrador", "cocinero", "repartidor"]);
    expect(esquemaRolEquipoDto.safeParse("cajero").success).toBe(false);
  });
});

describe("paginación", () => {
  it("esquemaConsultaPagina usa 1 y 10 por defecto y convierte texto", () => {
    expect(esquemaConsultaPagina.parse({})).toEqual({ pagina: 1, tamano: 10 });
    expect(esquemaConsultaPagina.parse({ pagina: "3", tamano: "20" })).toEqual({
      pagina: 3,
      tamano: 20,
    });
  });

  it.each([
    [{ pagina: 0 }],
    [{ pagina: 1.5 }],
    [{ tamano: 0 }],
    [{ tamano: TAMANO_PAGINA_MAXIMO + 1 }],
    [{ pagina: "abc" }],
  ])("esquemaConsultaPagina rechaza %j", (consulta) => {
    expect(esquemaConsultaPagina.safeParse(consulta).success).toBe(false);
  });

  it("esquemaPaginaDe valida items, total, página y tamaño", () => {
    const esquema = esquemaPaginaDe(z.object({ id: esquemaId }));
    expect(
      esquema.safeParse({ items: [{ id: "a" }], total: 1, pagina: 1, tamano: 10 }).success,
    ).toBe(true);
    expect(
      esquema.safeParse({ items: [{ id: "A" }], total: 1, pagina: 1, tamano: 10 }).success,
    ).toBe(false);
    expect(esquema.safeParse({ items: [], total: -1, pagina: 1, tamano: 10 }).success).toBe(false);
    expect(esquema.safeParse({ items: [], total: 0, pagina: 0, tamano: 10 }).success).toBe(false);
    expect(
      esquema.safeParse({
        items: Array.from({ length: TAMANO_PAGINA_MAXIMO + 1 }, () => ({ id: "a" })),
        total: 60,
        pagina: 1,
        tamano: TAMANO_PAGINA_MAXIMO,
      }).success,
    ).toBe(false);
  });
});

describe("ENDPOINTS", () => {
  it("todas las rutas del admin llevan el prefijo /admin", () => {
    const rutas = Object.values(ENDPOINTS).flatMap((recurso) =>
      Object.values(recurso).map(({ ruta }) => ruta),
    );
    expect(rutas.length).toBeGreaterThan(0);
    for (const ruta of rutas) expect(ruta.startsWith(`${PREFIJO_ADMIN}/`)).toBe(true);
  });
});
