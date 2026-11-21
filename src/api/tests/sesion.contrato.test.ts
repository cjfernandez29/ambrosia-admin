import { describe, expect, it } from "vitest";
import {
  ENDPOINTS,
  esquemaCamposDemasiadosIntentosDto,
  esquemaIniciarSesionDto,
  esquemaSesionDto,
} from "@/api";

describe("esquemaIniciarSesionDto", () => {
  it("normaliza el correo a minúsculas y sin espacios", () => {
    expect(
      esquemaIniciarSesionDto.parse({ correo: "  Cocinero@Ambrosia.com ", contrasena: "12345" }),
    ).toEqual({ correo: "cocinero@ambrosia.com", contrasena: "12345" });
  });

  it.each([
    ["correo inválido", { correo: "cocinero", contrasena: "x" }],
    ["correo demasiado largo", { correo: `${"a".repeat(250)}@a.com`, contrasena: "x" }],
    ["contraseña vacía", { correo: "a@a.com", contrasena: "" }],
    ["contraseña demasiado larga", { correo: "a@a.com", contrasena: "x".repeat(129) }],
    ["sin datos", {}],
  ])("rechaza %s", (_caso, datos) => {
    expect(esquemaIniciarSesionDto.safeParse(datos).success).toBe(false);
  });
});

describe("esquemaSesionDto", () => {
  const valida = {
    usuario: {
      id: "usuario-cocinero",
      nombre: "Luis Mendoza",
      correo: "cocinero@ambrosia.com",
      rol: "cocinero",
      iniciales: "LM",
    },
    expiraEn: "2026-11-21T22:00:00.000Z",
  };

  it("acepta una sesión válida", () => {
    expect(esquemaSesionDto.safeParse(valida).success).toBe(true);
  });

  it("rechaza un rol desconocido y nunca acepta contraseña extra en la salida", () => {
    expect(
      esquemaSesionDto.safeParse({ ...valida, usuario: { ...valida.usuario, rol: "cajero" } })
        .success,
    ).toBe(false);
    const conContrasena = esquemaSesionDto.parse({
      ...valida,
      usuario: { ...valida.usuario, contrasena: "12345" },
    });
    expect(conContrasena.usuario).not.toHaveProperty("contrasena");
  });

  it("los campos del 429 traen la fecha de reintento", () => {
    expect(
      esquemaCamposDemasiadosIntentosDto.safeParse({ reintentarEn: "2026-11-21T10:15:00.000Z" })
        .success,
    ).toBe(true);
    expect(esquemaCamposDemasiadosIntentosDto.safeParse({ reintentarEn: "luego" }).success).toBe(
      false,
    );
  });

  it("los endpoints de sesión son POST, GET y DELETE /admin/sesion", () => {
    expect(ENDPOINTS.sesion).toEqual({
      iniciar: { metodo: "POST", ruta: "/admin/sesion" },
      obtener: { metodo: "GET", ruta: "/admin/sesion" },
      cerrar: { metodo: "DELETE", ruta: "/admin/sesion" },
    });
  });
});
