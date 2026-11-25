import { describe, expect, it } from "vitest";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { cambiarContrasena } from "../../aplicacion/cambiar-contrasena";
import { crearRepositorioCuentaFake } from "../fakes/repositorio-cuenta-fake";

describe("cambiarContrasena", () => {
  it("valida antes de llamar al repositorio", async () => {
    const repositorio = crearRepositorioCuentaFake();
    await expect(
      cambiarContrasena(repositorio, { contrasenaActual: "12345", contrasenaNueva: "corta" }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.cambios).toEqual([]);
  });

  it("envía solo la contraseña actual y la nueva", async () => {
    const repositorio = crearRepositorioCuentaFake();
    await cambiarContrasena(repositorio, {
      contrasenaActual: "12345",
      contrasenaNueva: "nueva-clave-12",
      extra: "se descarta",
    });
    expect(repositorio.cambios).toEqual([
      { contrasenaActual: "12345", contrasenaNueva: "nueva-clave-12" },
    ]);
  });
});
