import { describe, expect, it } from "vitest";
import {
  contarAdministradoresActivos,
  esquemaCambiosUsuario,
  esquemaNuevoUsuario,
} from "../../dominio/usuario-equipo";
import { crearUsuarioDePrueba } from "../fakes/repositorio-usuarios-fake";

const valido = {
  nombre: "Marta Quispe",
  correo: " Marta@Ambrosia.com ",
  contrasena: "contrasena-segura-1",
  rol: "cocinero",
};

describe("esquemaNuevoUsuario", () => {
  it("normaliza el correo y acepta un usuario válido", () => {
    expect(esquemaNuevoUsuario.parse(valido).correo).toBe("marta@ambrosia.com");
  });

  it.each([
    ["nombre corto", { ...valido, nombre: "M" }],
    ["correo inválido", { ...valido, correo: "marta" }],
    ["contraseña de 11 caracteres", { ...valido, contrasena: "12345678901" }],
    ["contraseña de 129 caracteres", { ...valido, contrasena: "a".repeat(129) }],
    ["rol inexistente", { ...valido, rol: "cajero" }],
  ])("rechaza %s", (_caso, entrada) => {
    expect(esquemaNuevoUsuario.safeParse(entrada).success).toBe(false);
  });

  it("acepta contraseñas de 12 caracteres", () => {
    expect(esquemaNuevoUsuario.safeParse({ ...valido, contrasena: "123456789012" }).success).toBe(
      true,
    );
  });
});

describe("esquemaCambiosUsuario", () => {
  it("acepta cambios parciales y rechaza no cambiar nada", () => {
    expect(esquemaCambiosUsuario.safeParse({ rol: "repartidor" }).success).toBe(true);
    expect(esquemaCambiosUsuario.safeParse({}).success).toBe(false);
    expect(esquemaCambiosUsuario.safeParse({ contrasena: "corta" }).success).toBe(false);
  });
});

describe("contarAdministradoresActivos", () => {
  it("cuenta solo administradores activos", () => {
    expect(
      contarAdministradoresActivos([
        crearUsuarioDePrueba(),
        crearUsuarioDePrueba({ id: "b", activo: false }),
        crearUsuarioDePrueba({ id: "c", rol: "cocinero" }),
      ]),
    ).toBe(1);
  });
});
