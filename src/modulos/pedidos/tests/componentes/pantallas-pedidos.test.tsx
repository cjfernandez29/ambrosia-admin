import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { PantallaPedidos } from "../../componentes/pantalla-pedidos";
import { textosPedidos as textos } from "../../componentes/pedidos.textos";
import { VentanaDetallePedido } from "../../componentes/ventana-detalle-pedido";
import { busquedaActual, reiniciarNavegacion } from "./navegacion-falsa";

vi.mock("next/navigation", async () =>
  (await import("./navegacion-falsa")).moduloNavegacionFalso(),
);

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("PantallaPedidos", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    reiniciarNavegacion();
    useAvisos.setState({ actual: null });
    ingresarComo("administrador@ambrosia.com");
    simularAncho(1536);
  });
  afterEach(() => restaurarAncho());

  it("muestra las columnas del diseño y los pedidos del día", async () => {
    renderizarConProveedores(<PantallaPedidos />);
    expect(
      await screen.findByRole("button", { name: textos.tabla.verPedido("AM-0423") }),
    ).toBeInTheDocument();
    for (const columna of Object.values(textos.tabla.columnas)) {
      expect(screen.getByRole("columnheader", { name: columna })).toBeInTheDocument();
    }
    expect(screen.getAllByText(textos.tabla.alergias).length).toBeGreaterThan(0);
    expect(screen.getAllByText(textos.tabla.nota).length).toBeGreaterThan(0);
    expect(screen.getAllByText(`Yape · ${textos.tabla.pendiente}`).length).toBeGreaterThan(0);
  });

  it("tocar cualquier parte de la fila abre el panel lateral de detalle", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPedidos />);
    const fila = await screen.findByRole("row", { name: textos.tabla.verPedido("AM-0421") });
    await usuario.click(within(fila).getByText("Seco de pollo"));
    const panel = await screen.findByRole("dialog", { name: textos.detalle.panel });
    expect(within(panel).getByText("AM-0421")).toBeInTheDocument();
    expect(within(panel).getByRole("heading", { name: "Carlos Ramírez" })).toBeInTheDocument();
    expect(within(panel).getByText("260 g")).toBeInTheDocument();
    expect(within(panel).getByText("Arroz blanco")).toBeInTheDocument();
    expect(within(panel).getByText("110 g")).toBeInTheDocument();
    expect(within(panel).getByText("250 ml")).toBeInTheDocument();
    expect(within(panel).getByText("Ensalada mediana")).toBeInTheDocument();
    expect(within(panel).getByText("150 g")).toBeInTheDocument();
    expect(within(panel).queryByText(/operación/i)).not.toBeInTheDocument();
    expect(within(panel).getByText("Delivery · Inmediata")).toBeInTheDocument();
    expect(within(panel).getByText("S/ 21.90")).toBeInTheDocument();
    expect(within(panel).queryByRole("button", { name: /Pasar a/ })).not.toBeInTheDocument();
    await usuario.click(within(panel).getByRole("button", { name: textos.detalle.cerrar }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: textos.detalle.panel })).not.toBeInTheDocument(),
    );
  });

  it("el código subrayado también abre el panel", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPedidos />);
    const codigo = await screen.findByRole("button", { name: textos.tabla.verPedido("AM-0423") });
    expect(codigo).toHaveTextContent("AM-0423");
    await usuario.click(codigo);
    expect(await screen.findByRole("dialog", { name: textos.detalle.panel })).toBeInTheDocument();
  });

  it("ALERGIAS abre una ventana con las alergias sin abrir el panel", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPedidos />);
    const fila = await screen.findByRole("row", { name: textos.tabla.verPedido("AM-0421") });
    await usuario.click(
      within(fila).getByRole("button", { name: textos.tabla.verAlergias("Carlos Ramírez") }),
    );
    const ventana = await screen.findByRole("dialog", { name: textos.aviso.tituloAlergias });
    expect(within(ventana).getByText("Maní")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: textos.detalle.panel })).not.toBeInTheDocument();
  });

  it("NOTA abre una ventana con la nota del pedido", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPedidos />);
    const fila = await screen.findByRole("row", { name: textos.tabla.verPedido("AM-0421") });
    await usuario.click(
      within(fila).getByRole("button", { name: textos.tabla.verNota("Carlos Ramírez") }),
    );
    const ventana = await screen.findByRole("dialog", { name: textos.aviso.tituloNota });
    expect(within(ventana).getByText("Tocar el timbre dos veces.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: textos.detalle.panel })).not.toBeInTheDocument();
  });

  it("los chips muestran el contador de cada estado y filtran por la URL", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPedidos />);
    await screen.findByRole("button", { name: textos.tabla.verPedido("AM-0423") });
    const grupo = screen.getByRole("group", { name: textos.filtros.etiqueta });
    expect(await within(grupo).findByRole("button", { name: /Todos\s*14/ })).toBeInTheDocument();
    await usuario.click(within(grupo).getByRole("button", { name: /Pago por confirmar\s*3/ }));
    await waitFor(() => expect(busquedaActual()).toBe("estado=pago_por_confirmar"));
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: textos.tabla.verPedido("AM-0419") }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", { name: textos.tabla.verPedido("AM-0421") }),
    ).toBeInTheDocument();
  });

  it("lee el filtro de la URL y usa el valor por defecto si es inválido", async () => {
    reiniciarNavegacion("estado=entregado");
    const primera = renderizarConProveedores(<PantallaPedidos />);
    expect(
      await screen.findByRole("button", { name: textos.tabla.verPedido("AM-0411") }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: textos.tabla.verPedido("AM-0421") }),
    ).not.toBeInTheDocument();
    primera.unmount();

    reiniciarNavegacion("estado=inventado&pagina=abc");
    renderizarConProveedores(<PantallaPedidos />);
    expect(
      await screen.findByRole("button", { name: textos.tabla.verPedido("AM-0423") }),
    ).toBeInTheDocument();
  });

  it("busca por código o cliente y muestra el texto vacío", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPedidos />);
    await screen.findByRole("button", { name: textos.tabla.verPedido("AM-0423") });
    await usuario.type(screen.getByRole("searchbox", { name: textos.buscador.etiqueta }), "zzz");
    expect(await screen.findByText(textos.vacio)).toBeInTheDocument();
    await waitFor(() => expect(busquedaActual()).toBe("q=zzz"));
  });

  it("pagina de a 10 pedidos", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPedidos />);
    await screen.findByRole("button", { name: textos.tabla.verPedido("AM-0423") });
    await usuario.click(screen.getByRole("button", { name: /página 2/i }));
    await waitFor(() => expect(busquedaActual()).toBe("pagina=2"));
    expect(
      await screen.findByRole("button", { name: textos.tabla.verPedido("AM-0412") }),
    ).toBeInTheDocument();
  });

  it("en celular solo muestra código, cliente y estado", async () => {
    simularAncho(375);
    renderizarConProveedores(<PantallaPedidos />);
    await screen.findByRole("button", { name: textos.tabla.verPedido("AM-0423") });
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
  });

  it("sin permiso muestra el estado de error", async () => {
    ingresarComo("repartidor1@ambrosia.com");
    renderizarConProveedores(<PantallaPedidos />);
    expect(await screen.findByText(textos.errorCarga.titulo)).toBeInTheDocument();
  });
});

describe("VentanaDetallePedido", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    reiniciarNavegacion();
    ingresarComo("administrador@ambrosia.com");
  });

  it("muestra el detalle completo del pedido en una ventana", async () => {
    renderizarConProveedores(
      <VentanaDetallePedido pedidoId="pedido-am-0421" codigo="AM-0421" alCerrar={() => {}} />,
    );
    const ventana = await screen.findByRole("dialog", { name: "Pedido AM-0421" });
    expect(await within(ventana).findByText(/Maní/)).toBeInTheDocument();
    expect(within(ventana).getByText("Tocar el timbre dos veces.")).toBeInTheDocument();
    expect(within(ventana).getByText("Seco de pollo")).toBeInTheDocument();
    expect(within(ventana).getByText("260 g")).toBeInTheDocument();
    expect(within(ventana).getByText("250 ml")).toBeInTheDocument();
    expect(within(ventana).getByText("Delivery · Inmediata")).toBeInTheDocument();
    expect(within(ventana).getByText("S/ 21.90")).toBeInTheDocument();
    expect(within(ventana).getByText(textos.etapas.pago_por_confirmar)).toBeInTheDocument();
  });

  it("sin ensalada ni bebida muestra 0 g y 0 ml", async () => {
    renderizarConProveedores(
      <VentanaDetallePedido pedidoId="pedido-am-0413" codigo="AM-0413" alCerrar={() => {}} />,
    );
    const ventana = await screen.findByRole("dialog", { name: "Pedido AM-0413" });
    expect(await within(ventana).findByText("Pedro Silva")).toBeInTheDocument();
    expect(within(ventana).getByText("0 ml")).toBeInTheDocument();
  });

  it("cerrada no muestra nada", () => {
    renderizarConProveedores(<VentanaDetallePedido pedidoId={null} alCerrar={() => {}} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("un pedido inexistente muestra «no encontramos»", async () => {
    renderizarConProveedores(<VentanaDetallePedido pedidoId="no-existe" alCerrar={() => {}} />);
    expect(await screen.findByText(textos.detalle.noEncontrado.titulo)).toBeInTheDocument();
  });

  it("sin permiso muestra el estado de error", async () => {
    ingresarComo("cocinero@ambrosia.com");
    renderizarConProveedores(
      <VentanaDetallePedido pedidoId="pedido-am-0421" alCerrar={() => {}} />,
    );
    expect(await screen.findByText(textos.detalle.errorCarga.titulo)).toBeInTheDocument();
  });
});
