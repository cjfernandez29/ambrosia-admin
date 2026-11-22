import { describe, expect, it } from "vitest";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { empezarPedido } from "../../aplicacion/empezar-pedido";
import { imprimirEtiqueta } from "../../aplicacion/imprimir-etiqueta";
import { listarPedidosCocina } from "../../aplicacion/listar-pedidos-cocina";
import { marcarPedidoListo } from "../../aplicacion/marcar-pedido-listo";
import { obtenerEtiqueta } from "../../aplicacion/obtener-etiqueta";
import { crearRepositorioCocinaFake, crearServicioImpresionFake } from "../fakes/cocina-fakes";

describe("casos de uso de cocina", () => {
  it("lista, empieza, marca listo y obtiene la etiqueta", async () => {
    const repositorio = crearRepositorioCocinaFake();
    expect(await listarPedidosCocina(repositorio)).toHaveLength(1);
    expect((await empezarPedido(repositorio, "pedido-1")).etapa).toBe("en_cocina");
    expect((await marcarPedidoListo(repositorio, "pedido-1")).etapa).toBe("listo_para_entregar");
    expect((await obtenerEtiqueta(repositorio, "pedido-1")).direccion).toBe("Av. Balta 1");
    expect(repositorio.llamadas).toEqual([
      "pedidos",
      "empezar:pedido-1",
      "listo:pedido-1",
      "etiqueta:pedido-1",
    ]);
  });

  it("valida el id antes de llamar al repositorio", async () => {
    const repositorio = crearRepositorioCocinaFake();
    await expect(empezarPedido(repositorio, "../x")).rejects.toBeInstanceOf(ErrorValidacion);
    await expect(marcarPedidoListo(repositorio, "")).rejects.toBeInstanceOf(ErrorValidacion);
    await expect(obtenerEtiqueta(repositorio, 5)).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.llamadas).toEqual([]);
  });

  it("imprimirEtiqueta pide imprimir al servicio", () => {
    const servicio = crearServicioImpresionFake();
    imprimirEtiqueta(servicio);
    expect(servicio.veces).toBe(1);
  });
});
