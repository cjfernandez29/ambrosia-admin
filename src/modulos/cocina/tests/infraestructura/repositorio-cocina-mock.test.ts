import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import {
  ErrorAplicacion,
  ErrorConflicto,
  ErrorNoEncontrado,
  ErrorSinPermiso,
} from "@/shared/infraestructura/errors";
import { crearRepositorioCocina } from "../../infraestructura/fabrica-repositorio-cocina";
import { crearServicioImpresion } from "../../infraestructura/fabrica-servicio-impresion";
import { crearServicioImpresionNavegador } from "../../infraestructura/impresion-navegador";
import {
  aEtiqueta,
  aPedidoCocina,
  aPedidosCocina,
} from "../../infraestructura/mappers/mapeador-cocina";
import { crearRepositorioCocinaMock } from "../../infraestructura/mocks/repositorio-cocina-mock";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("repositorio de cocina (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("cocinero@ambrosia.com");
  });

  it("lista y avanza pedidos", async () => {
    const repositorio = crearRepositorioCocinaMock(0);
    expect(await repositorio.pedidos()).toHaveLength(6);
    expect((await repositorio.empezar("pedido-am-0419")).etapa).toBe("en_cocina");
    expect((await repositorio.marcarListo("pedido-am-0419")).etapa).toBe("listo_para_entregar");
    expect((await repositorio.etiqueta("pedido-am-0419")).direccion).toBe(
      "Av. Luis Gonzales 890, Chiclayo",
    );
  });

  it("traduce 409, 404 y 403", async () => {
    const repositorio = crearRepositorioCocinaMock(0);
    await expect(repositorio.marcarListo("pedido-am-0419")).rejects.toBeInstanceOf(ErrorConflicto);
    await expect(repositorio.empezar("pedido-am-0421")).rejects.toBeInstanceOf(ErrorNoEncontrado);
    ingresarComo("repartidor1@ambrosia.com");
    await expect(repositorio.pedidos()).rejects.toBeInstanceOf(ErrorSinPermiso);
  });

  it("la fábrica entrega el adaptador mock", async () => {
    expect(await crearRepositorioCocina().pedidos()).toHaveLength(6);
  });
});

describe("mapeadores de cocina", () => {
  it.each([aPedidosCocina, aPedidoCocina, aEtiqueta])("rechazan datos inválidos", (mapeador) => {
    expect(() => mapeador({ basura: true })).toThrow(ErrorAplicacion);
  });
});

describe("impresión del navegador", () => {
  afterEach(() => vi.restoreAllMocks());

  it("imprimir llama a window.print", () => {
    const imprimir = vi.spyOn(window, "print").mockImplementation(() => {});
    crearServicioImpresionNavegador().imprimir();
    crearServicioImpresion().imprimir();
    expect(imprimir).toHaveBeenCalledTimes(2);
  });
});
