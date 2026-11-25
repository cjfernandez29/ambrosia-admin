import { describe, expect, it } from "vitest";
import { esquemaCambioContrasena } from "../../dominio/cambio-contrasena";

describe("esquemaCambioContrasena", () => {
  it("acepta una contraseña nueva de al menos 12 caracteres y distinta de la actual", () => {
    expect(
      esquemaCambioContrasena.safeParse({
        contrasenaActual: "12345",
        contrasenaNueva: "nueva-clave-12",
      }).success,
    ).toBe(true);
  });

  it.each([
    [
      "actual vacía",
      { contrasenaActual: "", contrasenaNueva: "nueva-clave-12" },
      "contrasenaActual",
    ],
    ["nueva corta", { contrasenaActual: "12345", contrasenaNueva: "corta" }, "contrasenaNueva"],
    [
      "nueva igual a la actual",
      { contrasenaActual: "misma-clave-12", contrasenaNueva: "misma-clave-12" },
      "contrasenaNueva",
    ],
  ])("rechaza %s", (_caso, datos, campo) => {
    const resultado = esquemaCambioContrasena.safeParse(datos);
    expect(resultado.success).toBe(false);
    expect(resultado.error?.issues[0]?.path).toEqual([campo]);
  });
});
