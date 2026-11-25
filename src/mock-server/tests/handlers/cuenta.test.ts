import { beforeEach, describe, expect, it } from "vitest";
import { esErrorApi } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";

const cuenta = servidorMock.cuenta;

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (esErrorApi(e)) return { estado: e.estado, codigo: e.codigo, campos: e.campos };
    throw e;
  }
  throw new Error("no lanzó");
}

function ingresarComo(correo: string, contrasena = "12345") {
  return servidorMock.sesion.iniciar({ correo, contrasena });
}

describe("handlerCuenta", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
  });

  it("sin sesión responde 401", () => {
    expect(
      error(() =>
        cuenta.cambiarContrasena({ contrasenaActual: "12345", contrasenaNueva: "nueva-clave-12" }),
      ),
    ).toMatchObject({ estado: 401, codigo: "NO_AUTENTICADO" });
  });

  it("valida la entrada con 422", () => {
    ingresarComo("cocinero@ambrosia.com");
    expect(
      error(() =>
        cuenta.cambiarContrasena({ contrasenaActual: "12345", contrasenaNueva: "corta" }),
      ),
    ).toMatchObject({ estado: 422, codigo: "VALIDACION" });
  });

  it("con la contraseña actual incorrecta responde 422 en contrasenaActual, no 401", () => {
    ingresarComo("cocinero@ambrosia.com");
    expect(
      error(() =>
        cuenta.cambiarContrasena({ contrasenaActual: "otra", contrasenaNueva: "nueva-clave-12" }),
      ),
    ).toMatchObject({
      estado: 422,
      codigo: "VALIDACION",
      campos: { contrasenaActual: "La contraseña actual no es correcta." },
    });
  });

  it("cualquier rol cambia su contraseña y luego ingresa solo con la nueva", () => {
    ingresarComo("repartidor1@ambrosia.com");
    cuenta.cambiarContrasena({ contrasenaActual: "12345", contrasenaNueva: "nueva-clave-12" });
    servidorMock.sesion.cerrar();
    expect(error(() => ingresarComo("repartidor1@ambrosia.com"))).toMatchObject({
      estado: 401,
      codigo: "CREDENCIALES_INVALIDAS",
    });
    expect(ingresarComo("repartidor1@ambrosia.com", "nueva-clave-12").usuario.rol).toBe(
      "repartidor",
    );
  });
});
