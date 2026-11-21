import { afterEach, describe, expect, it, vi } from "vitest";
import { crearErrorApi } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { fijarAhora } from "@/mock-server/utils";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import { ErrorIngreso } from "../../dominio/error-ingreso";
import { crearProveedorSesion } from "../../infraestructura/fabrica-proveedor-sesion";
import { crearProveedorSesionMock } from "../../infraestructura/mocks/proveedor-sesion-mock";
import { crearProveedorSesionFake } from "../fakes/proveedor-sesion-fake";
import { probarContratoProveedorSesion } from "./contrato-proveedor-sesion";

probarContratoProveedorSesion(
  "mock",
  () => crearProveedorSesionMock(0),
  () => reiniciarServidorMock(),
);

let fakeCompartido = crearProveedorSesionFake();
probarContratoProveedorSesion(
  "fake",
  () => fakeCompartido,
  () => {
    fakeCompartido = crearProveedorSesionFake();
  },
);

async function rechazo(promesa: Promise<unknown>): Promise<unknown> {
  return promesa.then(
    () => {
      throw new Error("no rechazó");
    },
    (error: unknown) => error,
  );
}

describe("crearProveedorSesionMock", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    fijarAhora(null);
  });

  it("espera el retraso simulado antes de responder", async () => {
    reiniciarServidorMock();
    vi.useFakeTimers();
    let resuelta = false;
    const promesa = crearProveedorSesionMock(300)
      .obtenerSesion()
      .then(() => {
        resuelta = true;
      });
    await vi.advanceTimersByTimeAsync(299);
    expect(resuelta).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await promesa;
    expect(resuelta).toBe(true);
  });

  it("contraseña mala → ErrorIngreso credenciales", async () => {
    reiniciarServidorMock();
    const error = await rechazo(
      crearProveedorSesionMock(0).iniciarSesion({
        correo: "cocinero@ambrosia.com",
        contrasena: "mala",
      }),
    );
    expect(error).toBeInstanceOf(ErrorIngreso);
    expect((error as ErrorIngreso).motivo).toBe("credenciales");
  });

  it("5 fallos → ErrorIngreso bloqueado con la hora de reintento", async () => {
    reiniciarServidorMock();
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    const proveedor = crearProveedorSesionMock(0);
    let ultimo: unknown;
    for (let i = 0; i < 5; i += 1) {
      ultimo = await rechazo(
        proveedor.iniciarSesion({ correo: "cocinero@ambrosia.com", contrasena: "mala" }),
      );
    }
    expect(ultimo).toMatchObject({
      motivo: "bloqueado",
      reintentarEn: new Date("2026-11-21T15:15:00.000Z"),
    });
  });

  it("traduce los errores del servidor a errores de dominio", async () => {
    reiniciarServidorMock();
    vi.spyOn(servidorMock.sesion, "obtener").mockImplementation(() => {
      throw crearErrorApi("INTERNO", "caído");
    });
    const error = await rechazo(crearProveedorSesionMock(0).obtenerSesion());
    expect(error).toBeInstanceOf(ErrorAplicacion);
    expect((error as ErrorAplicacion).codigo).toBe("INTERNO");
  });

  it("la fábrica entrega el adaptador mock con USAR_MOCKS", async () => {
    reiniciarServidorMock();
    expect(await crearProveedorSesion().obtenerSesion()).toBeNull();
  });
});
