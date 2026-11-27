import { describe, expect, it } from "vitest";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { confirmarPago } from "../../aplicacion/confirmar-pago";
import { listarPagosConfirmados } from "../../aplicacion/listar-pagos-confirmados";
import { listarPagosPendientes } from "../../aplicacion/listar-pagos-pendientes";
import { obtenerCapturaPago } from "../../aplicacion/obtener-captura-pago";
import { rechazarPago } from "../../aplicacion/rechazar-pago";
import { esCapturaSegura } from "../../dominio/pago";
import { crearRepositorioPagosFake } from "../fakes/repositorio-pagos-fake";

describe("casos de uso de pagos", () => {
  it("listarPagosPendientes lee la página pedida y valida el número", async () => {
    const repositorio = crearRepositorioPagosFake();
    expect((await listarPagosPendientes(repositorio)).items).toHaveLength(1);
    await listarPagosPendientes(repositorio, 3);
    await expect(listarPagosPendientes(repositorio, 0)).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.llamadas).toEqual(["pendientes:1", "pendientes:3"]);
  });

  it("obtenerCapturaPago valida el id", async () => {
    const repositorio = crearRepositorioPagosFake();
    expect(await obtenerCapturaPago(repositorio, "pedido-1")).toMatch(/^data:image/);
    await expect(obtenerCapturaPago(repositorio, "../x")).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.llamadas).toEqual(["captura:pedido-1"]);
  });

  it("confirmarPago valida el id", async () => {
    const repositorio = crearRepositorioPagosFake();
    expect((await confirmarPago(repositorio, "pedido-1")).estado).toBe("confirmado");
    await expect(confirmarPago(repositorio, "../x")).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.llamadas).toEqual(["confirmar:pedido-1"]);
  });

  it("rechazarPago recorta el motivo y lo omite si está vacío", async () => {
    const repositorio = crearRepositorioPagosFake();
    await rechazarPago(repositorio, "pedido-1", "  Monto distinto ");
    await rechazarPago(repositorio, "pedido-1", "   ");
    await rechazarPago(repositorio, "pedido-1");
    expect(repositorio.llamadas).toEqual([
      "rechazar:pedido-1:Monto distinto",
      "rechazar:pedido-1:",
      "rechazar:pedido-1:",
    ]);
  });

  it("rechazarPago rechaza motivos de más de 200 caracteres", async () => {
    const repositorio = crearRepositorioPagosFake();
    await expect(rechazarPago(repositorio, "pedido-1", "x".repeat(201))).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    expect(repositorio.llamadas).toEqual([]);
  });

  it("listarPagosConfirmados valida el día y la página", async () => {
    const repositorio = crearRepositorioPagosFake();
    await listarPagosConfirmados(repositorio, { dia: "2026-11-21", pagina: 2 });
    await expect(
      listarPagosConfirmados(repositorio, { dia: "hoy", pagina: 1 }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    await expect(
      listarPagosConfirmados(repositorio, { dia: "2026-11-21", pagina: 0 }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.llamadas).toEqual(["confirmados:2026-11-21:2"]);
  });

  it("solo acepta capturas que son imágenes", () => {
    expect(esCapturaSegura("data:image/png;base64,AAAA")).toBe(true);
    expect(esCapturaSegura("data:image/svg+xml;charset=utf-8,%3Csvg%3E")).toBe(true);
    expect(esCapturaSegura("https://cdn.ambrosia.pe/captura.jpg")).toBe(true);
    expect(esCapturaSegura("blob:http://localhost:3005/abc")).toBe(true);
    expect(esCapturaSegura("javascript:alert(1)")).toBe(false);
    expect(esCapturaSegura("data:text/html,<script>")).toBe(false);
    expect(esCapturaSegura("http://inseguro.com/a.png")).toBe(false);
    expect(esCapturaSegura(null)).toBe(false);
  });
});
