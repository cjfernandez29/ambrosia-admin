import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { PantallaDetallePedido } from "../../componentes/pantalla-detalle-pedido";
import { PantallaPedidos } from "../../componentes/pantalla-pedidos";
import { textosPedidos as textos } from "../../componentes/pedidos.textos";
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
      await screen.findByRole("link", { name: textos.tabla.verPedido("AM-0423") }),
    ).toBeInTheDocument();
    for (const columna of Object.values(textos.tabla.columnas)) {
      expect(screen.getByRole("columnheader", { name: columna })).toBeInTheDocument();
    }
    expect(screen.getAllByText(/ALERGIA/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(textos.tabla.nota).length).toBeGreaterThan(0);
    expect(screen.getAllByText(`Yape · ${textos.tabla.pendiente}`).length).toBeGreaterThan(0);
  });

  it("los chips muestran el contador de cada estado y filtran por la URL", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPedidos />);
    await screen.findByRole("link", { name: textos.tabla.verPedido("AM-0423") });
    const grupo = screen.getByRole("group", { name: textos.filtros.etiqueta });
    expect(await within(grupo).findByRole("button", { name: /Todos\s*14/ })).toBeInTheDocument();
    await usuario.click(within(grupo).getByRole("button", { name: /Pago por confirmar\s*3/ }));
    await waitFor(() => expect(busquedaActual()).toBe("estado=pago_por_confirmar"));
    await waitFor(() =>
      expect(
        screen.queryByRole("link", { name: textos.tabla.verPedido("AM-0419") }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole("link", { name: textos.tabla.verPedido("AM-0421") }),
    ).toBeInTheDocument();
  });

  it("lee el filtro de la URL y usa el valor por defecto si es inválido", async () => {
    reiniciarNavegacion("estado=entregado");
    const primera = renderizarConProveedores(<PantallaPedidos />);
    expect(
      await screen.findByRole("link", { name: textos.tabla.verPedido("AM-0411") }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: textos.tabla.verPedido("AM-0421") }),
    ).not.toBeInTheDocument();
    primera.unmount();

    reiniciarNavegacion("estado=inventado&pagina=abc");
    renderizarConProveedores(<PantallaPedidos />);
    expect(
      await screen.findByRole("link", { name: textos.tabla.verPedido("AM-0423") }),
    ).toBeInTheDocument();
  });

  it("busca por código o cliente y muestra el texto vacío", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPedidos />);
    await screen.findByRole("link", { name: textos.tabla.verPedido("AM-0423") });
    await usuario.type(screen.getByRole("searchbox", { name: textos.buscador.etiqueta }), "zzz");
    expect(await screen.findByText(textos.vacio)).toBeInTheDocument();
    await waitFor(() => expect(busquedaActual()).toBe("q=zzz"));
  });

  it("pagina de a 10 pedidos", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPedidos />);
    await screen.findByRole("link", { name: textos.tabla.verPedido("AM-0423") });
    await usuario.click(screen.getByRole("button", { name: /página 2/i }));
    await waitFor(() => expect(busquedaActual()).toBe("pagina=2"));
    expect(
      await screen.findByRole("link", { name: textos.tabla.verPedido("AM-0412") }),
    ).toBeInTheDocument();
  });

  it("en celular solo muestra código, cliente y estado", async () => {
    simularAncho(375);
    renderizarConProveedores(<PantallaPedidos />);
    await screen.findByRole("link", { name: textos.tabla.verPedido("AM-0423") });
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
  });

  it("sin permiso muestra el estado de error", async () => {
    ingresarComo("repartidor1@ambrosia.com");
    renderizarConProveedores(<PantallaPedidos />);
    expect(await screen.findByText(textos.errorCarga.titulo)).toBeInTheDocument();
  });
});

describe("PantallaDetallePedido", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    reiniciarNavegacion();
    useAvisos.setState({ actual: null });
    ingresarComo("administrador@ambrosia.com");
  });

  it("muestra alergias, notas, plato en gramos, entrega, pago y total", async () => {
    renderizarConProveedores(<PantallaDetallePedido id="pedido-am-0421" />);
    expect(await screen.findByRole("heading", { name: "Pedido AM-0421" })).toBeInTheDocument();
    expect(screen.getByText(/Maní/)).toBeInTheDocument();
    expect(screen.getByText("Tocar el timbre dos veces.")).toBeInTheDocument();
    expect(screen.getByText("Seco de pollo · 260 g")).toBeInTheDocument();
    expect(screen.getByText("Arroz blanco · 110 g")).toBeInTheDocument();
    expect(screen.getByText("Chicha morada con stevia · 250 ml")).toBeInTheDocument();
    expect(screen.getByText("Delivery · Inmediata")).toBeInTheDocument();
    expect(screen.getAllByText("S/ 21.90")).toHaveLength(2);
    expect(screen.getByText(textos.etapas.pago_por_confirmar)).toBeInTheDocument();
  });

  it("con el pago sin confirmar no ofrece cambiar de estado", async () => {
    renderizarConProveedores(<PantallaDetallePedido id="pedido-am-0421" />);
    await screen.findByRole("heading", { name: "Pedido AM-0421" });
    expect(screen.getByText(textos.detalle.sinTransiciones.pago_por_confirmar)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Pasar a/ })).not.toBeInTheDocument();
  });

  it("con el pago rechazado explica que el cliente debe reenviar la captura", async () => {
    renderizarConProveedores(<PantallaDetallePedido id="pedido-am-0420" />);
    expect(
      await screen.findByText(textos.detalle.sinTransiciones.pago_rechazado),
    ).toBeInTheDocument();
  });

  it("solo ofrece la transición válida y la aplica con aviso", async () => {
    const { usuario } = renderizarConProveedores(<PantallaDetallePedido id="pedido-am-0419" />);
    const boton = await screen.findByRole("button", { name: textos.detalle.pasarA("En cocina") });
    expect(screen.getAllByRole("button", { name: /Pasar a/ })).toHaveLength(1);
    await usuario.click(boton);
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(
        textos.detalle.avisoCambio("AM-0419", "En cocina"),
      ),
    );
    expect(await screen.findByText(textos.detalle.sinTransiciones.en_cocina)).toBeInTheDocument();
    expect(servidorMock.pedidos.obtener("pedido-am-0419").estado).toBe("en_cocina");
  });

  it("un delivery listo en cocina manda a Asignar entregas", async () => {
    renderizarConProveedores(<PantallaDetallePedido id="pedido-am-0415" />);
    expect(
      await screen.findByText(textos.detalle.sinTransiciones.listo_para_entregar),
    ).toBeInTheDocument();
  });

  it("un pedido inexistente muestra «no encontramos»", async () => {
    renderizarConProveedores(<PantallaDetallePedido id="no-existe" />);
    expect(await screen.findByText(textos.detalle.noEncontrado.titulo)).toBeInTheDocument();
  });

  it("sin permiso muestra el estado de error", async () => {
    ingresarComo("cocinero@ambrosia.com");
    renderizarConProveedores(<PantallaDetallePedido id="pedido-am-0421" />);
    expect(await screen.findByText(textos.detalle.errorCarga.titulo)).toBeInTheDocument();
  });

  it.each([375, 768, 1280, 1536])("se muestra completo a %i px", async (ancho) => {
    simularAncho(ancho);
    renderizarConProveedores(<PantallaDetallePedido id="pedido-am-0413" />);
    expect(await screen.findByRole("heading", { name: "Pedido AM-0413" })).toBeInTheDocument();
    expect(screen.getByText("Pedro Silva")).toBeInTheDocument();
    restaurarAncho();
  });
});
