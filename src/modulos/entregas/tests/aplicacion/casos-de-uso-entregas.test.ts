import { describe, expect, it } from "vitest";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { asignarRepartidor } from "../../aplicacion/asignar-repartidor";
import { listarPedidosListos } from "../../aplicacion/listar-pedidos-listos";
import { listarRepartidoresActivos } from "../../aplicacion/listar-repartidores-activos";
import { marcarEntregado } from "../../aplicacion/marcar-entregado";
import { obtenerMisEntregas } from "../../aplicacion/obtener-mis-entregas";
import { registrarEntregaDirecta } from "../../aplicacion/registrar-entrega-directa";
import { conEntregaMarcada, enlaceTelefono, sinPedidoListo } from "../../dominio/entrega";
import {
  crearMisEntregasDePrueba,
  crearPedidoListoDePrueba,
  crearRepositorioEntregasFake,
  crearRepositorioMisEntregasFake,
} from "../fakes/entregas-fakes";

describe("casos de uso de entregas (administrador)", () => {
  it("lista pedidos listos y repartidores activos", async () => {
    const repositorio = crearRepositorioEntregasFake();
    expect(await listarPedidosListos(repositorio)).toHaveLength(1);
    expect(await listarRepartidoresActivos(repositorio)).toHaveLength(1);
  });

  it("entrega directa y asignar validan los ids", async () => {
    const repositorio = crearRepositorioEntregasFake();
    expect((await registrarEntregaDirecta(repositorio, "pedido-1")).estado).toBe("entregado");
    expect((await asignarRepartidor(repositorio, "pedido-1", "usuario-repartidor-1")).estado).toBe(
      "en_camino",
    );
    await expect(registrarEntregaDirecta(repositorio, "../x")).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    await expect(asignarRepartidor(repositorio, "pedido-1", "")).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    expect(repositorio.llamadas).toEqual([
      "directa:pedido-1",
      "asignar:pedido-1:usuario-repartidor-1",
    ]);
  });
});

describe("casos de uso de entregas (repartidor)", () => {
  it("obtiene sus entregas y marca entregado", async () => {
    const repositorio = crearRepositorioMisEntregasFake();
    expect((await obtenerMisEntregas(repositorio)).porEntregar).toBe(1);
    expect((await marcarEntregado(repositorio, "pedido-1")).estado).toBe("entregado");
    await expect(marcarEntregado(repositorio, "A B")).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.llamadas).toEqual(["obtener:1", "entregado:pedido-1"]);
  });

  it("solo arma enlaces tel: con dígitos y un + inicial", () => {
    expect(enlaceTelefono("+51987654321")).toBe("tel:+51987654321");
    expect(enlaceTelefono("987654321")).toBe("tel:987654321");
    for (const malo of ["", "abc", "+51 987", "javascript:alert(1)", "123", "+51987654321;rm"]) {
      expect(enlaceTelefono(malo)).toBeNull();
    }
  });
});

describe("reglas optimistas de entregas", () => {
  it("sinPedidoListo quita solo el pedido indicado", () => {
    const otro = crearPedidoListoDePrueba({ id: "pedido-2" });
    expect(sinPedidoListo([crearPedidoListoDePrueba(), otro], "pedido-1")).toEqual([otro]);
  });

  it("conEntregaMarcada mueve la entrega a entregados y no toca lo ajeno", () => {
    const mias = crearMisEntregasDePrueba();
    expect(conEntregaMarcada(mias, "pedido-1")).toMatchObject({
      porEntregar: 0,
      entregadosHoy: 1,
      entregas: { items: [], total: 0 },
    });
    expect(conEntregaMarcada(mias, "pedido-x")).toBe(mias);
  });

  it("obtenerMisEntregas corrige páginas inválidas", async () => {
    const repositorio = crearRepositorioMisEntregasFake();
    await obtenerMisEntregas(repositorio, 0);
    await obtenerMisEntregas(repositorio, 3);
    expect(repositorio.llamadas).toEqual(["obtener:1", "obtener:3"]);
  });
});
