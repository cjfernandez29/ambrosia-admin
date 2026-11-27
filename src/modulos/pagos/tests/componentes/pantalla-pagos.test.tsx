import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { PantallaPagos } from "../../componentes/pantalla-pagos";
import { textosPagos as textos } from "../../componentes/pagos.textos";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("PantallaPagos", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    useAvisos.setState({ actual: null });
    ingresarComo("administrador@ambrosia.com");
    simularAncho(1536);
  });
  afterEach(() => {
    restaurarAncho();
    vi.useRealTimers();
  });

  it("muestra las tarjetas con el botón de captura, plato, método, monto y número de pedido", async () => {
    renderizarConProveedores(<PantallaPagos />);
    expect(await screen.findByText(textos.pendientes.contador(3))).toBeInTheDocument();
    const tarjeta = (await screen.findAllByRole("article"))[0]!;
    expect(within(tarjeta).getByText("Carlos Ramírez")).toBeInTheDocument();
    expect(within(tarjeta).getByText(textos.tarjeta.capturaEtiqueta)).toBeInTheDocument();
    expect(within(tarjeta).queryByRole("img")).not.toBeInTheDocument();
    expect(
      within(tarjeta).getByRole("button", { name: /Ver captura AM-0421/ }),
    ).toBeInTheDocument();
    expect(within(tarjeta).getByText("Seco de pollo")).toBeInTheDocument();
    expect(within(tarjeta).getByText("Yape")).toBeInTheDocument();
    expect(within(tarjeta).getByText("S/ 21.90")).toBeInTheDocument();
    expect(within(tarjeta).getByText("AM-0421", { selector: "dd" })).toBeInTheDocument();
  });

  it("confirmar muestra el aviso, saca el pago de la lista y lo manda a cocina", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPagos />);
    await screen.findByText(textos.pendientes.contador(3));
    await usuario.click(screen.getByRole("button", { name: /Confirmar pago AM-0421/ }));
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.avisos.confirmado("AM-0421")),
    );
    expect(await screen.findByText(textos.pendientes.contador(2))).toBeInTheDocument();
    expect(servidorMock.pedidos.obtener("pedido-am-0421").pago.estado).toBe("confirmado");
    expect(
      servidorMock.pedidos.contadoresPorEstado({}).porEtapa.find((e) => e.etapa === "por_preparar")
        ?.cantidad,
    ).toBe(3);
  });

  it("rechazar pide confirmación, acepta un motivo y avisa", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPagos />);
    await screen.findByText(textos.pendientes.contador(3));
    await usuario.click(screen.getByRole("button", { name: /Rechazar AM-0422/ }));
    const ventana = await screen.findByRole("dialog", { name: textos.rechazo.titulo });
    await usuario.type(within(ventana).getByLabelText(textos.rechazo.motivo), "Monto distinto");
    await usuario.click(within(ventana).getByRole("button", { name: textos.rechazo.confirmar }));
    await waitFor(() => expect(useAvisos.getState().actual?.texto).toBe(textos.avisos.rechazado));
    expect(await screen.findByText(textos.pendientes.contador(2))).toBeInTheDocument();
    expect(servidorMock.pedidos.obtener("pedido-am-0422").pago.estado).toBe("rechazado");
  });

  it("cancelar el rechazo no cambia nada", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPagos />);
    await screen.findByText(textos.pendientes.contador(3));
    await usuario.click(screen.getByRole("button", { name: /Rechazar AM-0422/ }));
    const ventana = await screen.findByRole("dialog", { name: textos.rechazo.titulo });
    await usuario.click(within(ventana).getByRole("button", { name: textos.rechazo.cancelar }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByText(textos.pendientes.contador(3))).toBeInTheDocument();
  });

  it("la captura se pide al abrir la ventana y se carga en diferido", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPagos />);
    await usuario.click(await screen.findByRole("button", { name: /Ver captura AM-0421/ }));
    const ventana = await screen.findByRole("dialog", { name: textos.captura.titulo("AM-0421") });
    const imagen = await within(ventana).findByRole("img", {
      name: textos.tarjeta.altCaptura("AM-0421"),
    });
    expect(imagen).toHaveAttribute("src", expect.stringMatching(/^data:image\/svg\+xml/));
    expect(imagen).toHaveAttribute("loading", "lazy");
    expect(imagen).toHaveAttribute("decoding", "async");
    await usuario.click(within(ventana).getByRole("button", { name: textos.captura.cerrar }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("si otra persona ya resolvió el pago muestra el error y refresca la lista", async () => {
    const { usuario } = renderizarConProveedores(<PantallaPagos />);
    await screen.findByText(textos.pendientes.contador(3));
    servidorMock.pagos.confirmar("pedido-am-0421");
    await usuario.click(screen.getByRole("button", { name: /Confirmar pago AM-0421/ }));
    await waitFor(() => expect(useAvisos.getState().actual?.texto).toBe(textos.avisos.error));
    expect(await screen.findByText(textos.pendientes.contador(2))).toBeInTheDocument();
  });

  it("sin pagos pendientes muestra el texto del diseño", async () => {
    for (const id of ["pedido-am-0421", "pedido-am-0422", "pedido-am-0423"]) {
      servidorMock.pagos.confirmar(id);
    }
    renderizarConProveedores(<PantallaPagos />);
    expect(await screen.findByText(textos.pendientes.vacio)).toBeInTheDocument();
  });

  it("muestra los pagos confirmados del día en una tabla paginada", async () => {
    renderizarConProveedores(<PantallaPagos />);
    const tabla = await screen.findByRole("table", { name: textos.confirmados.titulo });
    expect(within(tabla).getByText("AM-0419")).toBeInTheDocument();
    for (const columna of Object.values(textos.confirmados.columnas)) {
      expect(within(tabla).getByRole("columnheader", { name: columna })).toBeInTheDocument();
    }
  });

  it("consulta los pendientes cada 15 segundos", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderizarConProveedores(<PantallaPagos />);
    await screen.findByText(textos.pendientes.contador(3));
    servidorMock.pagos.confirmar("pedido-am-0421");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_100);
    });
    expect(await screen.findByText(textos.pendientes.contador(2))).toBeInTheDocument();
  });

  it("sin permiso muestra el estado de error", async () => {
    ingresarComo("cocinero@ambrosia.com");
    renderizarConProveedores(<PantallaPagos />);
    expect(await screen.findByText(textos.pendientes.errorCarga.titulo)).toBeInTheDocument();
  });

  it.each([375, 768, 1280, 1536])("se muestra completa a %i px", async (ancho) => {
    simularAncho(ancho);
    renderizarConProveedores(<PantallaPagos />);
    expect(await screen.findByText(textos.pendientes.contador(3))).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(3);
  });
});
