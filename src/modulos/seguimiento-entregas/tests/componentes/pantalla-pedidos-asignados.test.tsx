import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { escribirDb } from "@/mock-server/db";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { PantallaPedidosAsignados } from "../../componentes/pantalla-pedidos-asignados";
import { textosSeguimientoEntregas } from "../../componentes/seguimiento-entregas.textos";
import { busquedaActual, reiniciarNavegacion } from "./navegacion-falsa";

vi.mock("next/navigation", async () =>
  (await import("./navegacion-falsa")).moduloNavegacionFalso(),
);

const textos = textosSeguimientoEntregas;

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

function enlace(codigo: string) {
  return screen.queryByRole("button", { name: textos.tabla.verPedido(codigo) });
}

describe("PantallaPedidosAsignados", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    reiniciarNavegacion();
    ingresarComo("administrador@ambrosia.com");
    simularAncho(1536);
  });
  afterEach(restaurarAncho);

  it("muestra los pedidos asignados con repartidor, estado y columnas", async () => {
    renderizarConProveedores(<PantallaPedidosAsignados />);
    const boton = await screen.findByRole("button", { name: textos.tabla.verPedido("AM-0413") });
    expect(boton).not.toHaveAttribute("href");
    for (const columna of Object.values(textos.tabla.columnas)) {
      expect(screen.getByRole("columnheader", { name: columna })).toBeInTheDocument();
    }
    const fila = enlace("AM-0411")?.closest("tr") as HTMLElement;
    expect(within(fila).getByText("Pedro Silva")).toBeInTheDocument();
    expect(within(fila).getByText(textos.estados.entregado)).toBeInTheDocument();
    expect(enlace("AM-0412")).toBeInTheDocument();
  });

  it("al pulsar el código abre la ventana con el detalle del pedido", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPedidosAsignados />);
    await usuario.click(
      await screen.findByRole("button", { name: textos.tabla.verPedido("AM-0413") }),
    );
    const ventana = await screen.findByRole("dialog", { name: "Pedido AM-0413" });
    expect(await within(ventana).findByText("Lomo saltado")).toBeInTheDocument();
    expect(within(ventana).getByText("Pedro Silva")).toBeInTheDocument();
    expect(within(ventana).getByText("0 ml")).toBeInTheDocument();
    expect(within(ventana).queryByText(/operación/i)).not.toBeInTheDocument();
    await usuario.click(within(ventana).getByRole("button", { name: /cerrar/i }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("los chips cuentan por repartidor y filtran por la URL", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPedidosAsignados />);
    await screen.findByRole("button", { name: textos.tabla.verPedido("AM-0413") });
    const grupo = screen.getByRole("group", { name: textos.filtros.etiqueta });
    expect(within(grupo).getByRole("button", { name: /Todos\s*3/ })).toBeInTheDocument();
    expect(within(grupo).getByRole("button", { name: /Pedro Silva\s*2/ })).toBeInTheDocument();
    await usuario.click(within(grupo).getByRole("button", { name: /Jorge Ruiz\s*1/ }));
    await waitFor(() => expect(busquedaActual()).toBe("repartidor=usuario-repartidor-2"));
    await waitFor(() => expect(enlace("AM-0413")).not.toBeInTheDocument());
    expect(enlace("AM-0412")).toBeInTheDocument();
    await usuario.click(within(grupo).getByRole("button", { name: /Todos/ }));
    await waitFor(() => expect(busquedaActual()).toBe(""));
    expect(
      await screen.findByRole("button", { name: textos.tabla.verPedido("AM-0413") }),
    ).toBeInTheDocument();
  });

  it("lee el repartidor de la URL y avisa si no tiene pedidos", async () => {
    reiniciarNavegacion("repartidor=usuario-repartidor-3");
    renderizarConProveedores(<PantallaPedidosAsignados />);
    expect(await screen.findByText(textos.vacio)).toBeInTheDocument();
  });

  it("sin asignaciones en el día muestra el estado vacío", async () => {
    escribirDb((db) => ({
      ...db,
      pedidos: db.pedidos.map((pedido) => ({ ...pedido, repartidor: null })),
    }));
    renderizarConProveedores(<PantallaPedidosAsignados />);
    expect(await screen.findByText(textos.vacioDelDia)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("pagina la tabla de 10 en 10 y vuelve a la primera página al cambiar de repartidor", async () => {
    escribirDb((db) => {
      const base = db.pedidos.find((pedido) => pedido.id === "pedido-am-0413");
      if (!base) return db;
      const extra = Array.from({ length: 10 }, (_, indice) => ({
        ...base,
        id: `pedido-extra-${indice}`,
        codigo: `AM-${9000 + indice}`,
      }));
      return { ...db, pedidos: [...db.pedidos, ...extra] };
    });
    const { usuario } = renderizarConProveedores(<PantallaPedidosAsignados />);
    expect(await screen.findByText(/Mostrando 1–10 de 13 pedidos/)).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Página 2" }));
    expect(await screen.findByText(/Mostrando 11–13 de 13 pedidos/)).toBeInTheDocument();
    const grupo = screen.getByRole("group", { name: textos.filtros.etiqueta });
    await usuario.click(within(grupo).getByRole("button", { name: /Pedro Silva/ }));
    expect(await screen.findByText(/Mostrando 1–10 de 12 pedidos/)).toBeInTheDocument();
  });

  it("si falla la carga muestra el error con reintento", async () => {
    ingresarComo("repartidor1@ambrosia.com");
    renderizarConProveedores(<PantallaPedidosAsignados />);
    expect(await screen.findByText(textos.errorCarga.titulo)).toBeInTheDocument();
  });
});
