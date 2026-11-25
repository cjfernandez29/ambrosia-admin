import { describe, expect, it } from "vitest";
import { ENDPOINTS, esquemaCambiarContrasenaDto } from "@/api";

describe("esquemaCambiarContrasenaDto", () => {
  it("acepta una contraseña nueva de 12 caracteres distinta de la actual", () => {
    expect(
      esquemaCambiarContrasenaDto.safeParse({
        contrasenaActual: "12345",
        contrasenaNueva: "nueva-clave-12",
      }).success,
    ).toBe(true);
  });

  it.each([
    ["actual vacía", { contrasenaActual: "", contrasenaNueva: "nueva-clave-12" }],
    ["nueva corta", { contrasenaActual: "12345", contrasenaNueva: "corta" }],
    ["nueva demasiado larga", { contrasenaActual: "12345", contrasenaNueva: "x".repeat(129) }],
    [
      "nueva igual a la actual",
      { contrasenaActual: "misma-clave-12", contrasenaNueva: "misma-clave-12" },
    ],
    ["sin datos", {}],
  ])("rechaza %s", (_caso, datos) => {
    expect(esquemaCambiarContrasenaDto.safeParse(datos).success).toBe(false);
  });

  it("usa PUT /admin/me/contrasena", () => {
    expect(ENDPOINTS.cuenta.cambiarContrasena).toEqual({
      metodo: "PUT",
      ruta: "/admin/me/contrasena",
    });
  });
});
