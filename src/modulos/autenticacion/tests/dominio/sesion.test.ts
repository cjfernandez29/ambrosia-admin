import { describe, expect, it } from "vitest";
import { esquemaCredencialesIngreso } from "../../dominio/credenciales-ingreso";
import { ErrorIngreso } from "../../dominio/error-ingreso";
import { esquemaSesion, estaVigente } from "../../dominio/sesion";
import { esquemaUsuarioSesion } from "../../dominio/usuario-sesion";
import { EXPIRA_DE_PRUEBA, crearSesionDePrueba } from "../fakes/proveedor-sesion-fake";

describe("estaVigente", () => {
  const sesion = crearSesionDePrueba();

  it("es vigente antes de expirar y deja de serlo al expirar", () => {
    expect(estaVigente(sesion, new Date(EXPIRA_DE_PRUEBA.getTime() - 1))).toBe(true);
    expect(estaVigente(sesion, EXPIRA_DE_PRUEBA)).toBe(false);
  });
});

describe("esquemaSesion", () => {
  it("acepta fechas Date o ISO y devuelve Date", () => {
    const resultado = esquemaSesion.parse({
      ...crearSesionDePrueba(),
      expiraEn: "2026-11-21T22:00:00.000Z",
    });
    expect(resultado.expiraEn).toBeInstanceOf(Date);
  });

  it("rechaza fechas inválidas o nulas", () => {
    const base = crearSesionDePrueba();
    expect(esquemaSesion.safeParse({ ...base, expiraEn: "mañana" }).success).toBe(false);
    expect(esquemaSesion.safeParse({ ...base, expiraEn: null }).success).toBe(false);
    expect(esquemaSesion.safeParse({ ...base, expiraEn: new Date("x") }).success).toBe(false);
  });
});

describe("esquemaUsuarioSesion", () => {
  const valido = crearSesionDePrueba("cocinero").usuario;

  it("acepta un usuario válido y rechaza un rol desconocido", () => {
    expect(esquemaUsuarioSesion.safeParse(valido).success).toBe(true);
    expect(esquemaUsuarioSesion.safeParse({ ...valido, rol: "cajero" }).success).toBe(false);
    expect(esquemaUsuarioSesion.safeParse({ ...valido, iniciales: "LMX" }).success).toBe(false);
  });
});

describe("esquemaCredencialesIngreso", () => {
  it("normaliza el correo", () => {
    expect(
      esquemaCredencialesIngreso.parse({ correo: " Cocinero@Ambrosia.COM ", contrasena: "12345" }),
    ).toEqual({ correo: "cocinero@ambrosia.com", contrasena: "12345" });
  });

  it("rechaza correo inválido y contraseña vacía o larga", () => {
    expect(esquemaCredencialesIngreso.safeParse({ correo: "x", contrasena: "1" }).success).toBe(
      false,
    );
    expect(
      esquemaCredencialesIngreso.safeParse({ correo: "a@a.com", contrasena: "" }).success,
    ).toBe(false);
    expect(
      esquemaCredencialesIngreso.safeParse({ correo: "a@a.com", contrasena: "x".repeat(129) })
        .success,
    ).toBe(false);
  });
});

describe("ErrorIngreso", () => {
  it("solo el bloqueo lleva fecha de reintento", () => {
    const hasta = new Date("2026-11-21T15:15:00.000Z");
    expect(new ErrorIngreso("bloqueado", hasta).reintentarEn).toEqual(hasta);
    expect(new ErrorIngreso("credenciales", hasta).reintentarEn).toBeNull();
    expect(new ErrorIngreso("inactivo").motivo).toBe("inactivo");
  });
});
