import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { ErrorAplicacion, ErrorConflicto, ErrorSinPermiso } from "@/shared/infraestructura/errors";
import { crearRepositorioPagos } from "../../infraestructura/fabrica-repositorio-pagos";
import {
  aPagoResuelto,
  aPaginaConfirmados,
  aPagosPendientes,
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
    expect(await repositorio.pendientes()).toHaveLength(3);
    expect((await repositorio.confirmar("pedido-am-0421")).estado).toBe("confirmado");
    expect((await repositorio.rechazar("pedido-am-0422", "Monto distinto")).estado).toBe(
      "rechazado",
    );
    expect(await repositorio.pendientes()).toHaveLength(1);
    const confirmados = await repositorio.confirmados({ dia: "2026-11-21", pagina: 1 });
    expect(confirmados).toMatchObject({ pagina: 1, tamano: 10 });
  });

  it("traduce el 409 y el 403", async () => {
    const repositorio = crearRepositorioPagosMock(0);
    await repositorio.confirmar("pedido-am-0421");
    await expect(repositorio.confirmar("pedido-am-0421")).rejects.toBeInstanceOf(ErrorConflicto);
    ingresarComo("cocinero@ambrosia.com");
    await expect(repositorio.pendientes()).rejects.toBeInstanceOf(ErrorSinPermiso);
  });

  it("la fábrica entrega el adaptador mock", async () => {
    expect(await crearRepositorioPagos().pendientes()).toHaveLength(3);
  });
});

describe("mapeadores de pagos", () => {
  it.each([aPagosPendientes, aPagoResuelto, aPaginaConfirmados])(
    "rechazan datos inválidos",
    (mapeador) => {
      expect(() => mapeador({ basura: true })).toThrow(ErrorAplicacion);
    },
  );
});
