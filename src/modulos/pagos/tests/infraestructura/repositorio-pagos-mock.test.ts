import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import {
  ErrorAplicacion,
  ErrorConflicto,
  ErrorNoEncontrado,
  ErrorSinPermiso,
} from "@/shared/infraestructura/errors";
import { crearRepositorioPagos } from "../../infraestructura/fabrica-repositorio-pagos";
import {
  aCapturaPago,
  aPagoResuelto,
  aPaginaConfirmados,
  aPaginaPendientes,
} from "../../infraestructura/mappers/mapeador-pago";
import { crearRepositorioPagosMock } from "../../infraestructura/mocks/repositorio-pagos-mock";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("repositorio de pagos (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("administrador@ambrosia.com");
  });

  it("lista pendientes, confirma, rechaza y lista confirmados", async () => {
    const repositorio = crearRepositorioPagosMock(0);
    const primera = await repositorio.pendientes(1);
    expect(primera).toMatchObject({ total: 3, pagina: 1, tamano: 12 });
    expect(primera.items[0]?.tieneCaptura).toBe(true);
    expect(await repositorio.captura("pedido-am-0421")).toMatch(/^data:image/);
    expect((await repositorio.confirmar("pedido-am-0421")).estado).toBe("confirmado");
    expect((await repositorio.rechazar("pedido-am-0422", "Monto distinto")).estado).toBe(
      "rechazado",
    );
    expect((await repositorio.pendientes(1)).items).toHaveLength(1);
    await expect(repositorio.captura("pedido-am-0421")).rejects.toBeInstanceOf(ErrorNoEncontrado);
    const confirmados = await repositorio.confirmados({ dia: "2026-11-21", pagina: 1 });
    expect(confirmados).toMatchObject({ pagina: 1, tamano: 10 });
  });

  it("traduce el 409 y el 403", async () => {
    const repositorio = crearRepositorioPagosMock(0);
    await repositorio.confirmar("pedido-am-0421");
    await expect(repositorio.confirmar("pedido-am-0421")).rejects.toBeInstanceOf(ErrorConflicto);
    ingresarComo("cocinero@ambrosia.com");
    await expect(repositorio.pendientes(1)).rejects.toBeInstanceOf(ErrorSinPermiso);
  });

  it("la fábrica entrega el adaptador mock", async () => {
    expect((await crearRepositorioPagos().pendientes(1)).total).toBe(3);
  });
});

describe("mapeadores de pagos", () => {
  it.each([aPaginaPendientes, aPagoResuelto, aPaginaConfirmados, aCapturaPago])(
    "rechazan datos inválidos",
    (mapeador) => {
      expect(() => mapeador({ basura: true })).toThrow(ErrorAplicacion);
    },
  );
});
