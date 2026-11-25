import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { ErrorNoAutenticado, ErrorValidacion } from "@/shared/infraestructura/errors";
import { crearRepositorioCuenta } from "../../infraestructura/fabrica-repositorio-cuenta";
import { crearRepositorioCuentaMock } from "../../infraestructura/mocks/repositorio-cuenta-mock";

const CAMBIO = { contrasenaActual: "12345", contrasenaNueva: "nueva-clave-12" };

function ingresarComo(correo: string, contrasena = "12345") {
  return servidorMock.sesion.iniciar({ correo, contrasena });
}

describe("repositorio de cuenta (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
  });

  it("la fábrica devuelve el adaptador mock", () => {
    expect(crearRepositorioCuenta().cambiarContrasena).toBeTypeOf("function");
  });

  it("cambia la contraseña de quien tiene la sesión", async () => {
    ingresarComo("cocinero@ambrosia.com");
    await crearRepositorioCuentaMock(0).cambiarContrasena(CAMBIO);
    servidorMock.sesion.cerrar();
    expect(ingresarComo("cocinero@ambrosia.com", "nueva-clave-12").usuario.rol).toBe("cocinero");
  });

  it("traduce la contraseña actual incorrecta a ErrorValidacion con su campo", async () => {
    ingresarComo("cocinero@ambrosia.com");
    const promesa = crearRepositorioCuentaMock(0).cambiarContrasena({
      ...CAMBIO,
      contrasenaActual: "otra",
    });
    await expect(promesa).rejects.toBeInstanceOf(ErrorValidacion);
    await expect(promesa).rejects.toMatchObject({
      campos: { contrasenaActual: "La contraseña actual no es correcta." },
    });
  });

  it("sin sesión lanza ErrorNoAutenticado", async () => {
    await expect(crearRepositorioCuentaMock(0).cambiarContrasena(CAMBIO)).rejects.toBeInstanceOf(
      ErrorNoAutenticado,
    );
  });
});
