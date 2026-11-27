import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { leerDb } from "@/mock-server/db";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { textosEntregas } from "../../componentes/entregas.textos";
import { PantallaAsignarEntregas } from "../../componentes/pantalla-asignar-entregas";
import { PantallaMisEntregas } from "../../componentes/pantalla-mis-entregas";

const asignar = textosEntregas.asignar;
const mias = textosEntregas.misEntregas;

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

function estadoDe(id: string) {
  return leerDb().pedidos.find((pedido) => pedido.id === id)?.estado;
}

describe("PantallaAsignarEntregas", () => {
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

  it("muestra los pedidos listos con sus datos", async () => {
    renderizarConProveedores(<PantallaAsignarEntregas />);
    expect(await screen.findByText(asignar.contador(2))).toBeInTheDocument();
    const tarjeta = screen.getByText(/AM-0415 · 12:00 – 12:30/).closest("article")!;
    expect(within(tarjeta).getByText("Sofía Mendoza")).toBeInTheDocument();
    expect(within(tarjeta).getByText("Pescado a la plancha")).toBeInTheDocument();
    expect(within(tarjeta).getByText("Av. Sáenz Peña 321, Chiclayo")).toBeInTheDocument();
    expect(within(tarjeta).getByText("Edificio azul, piso 2")).toBeInTheDocument();
    expect(within(tarjeta).getByText("Entregar en recepción.")).toBeInTheDocument();
  });

  it("la entrega directa avisa y saca el pedido de la lista", async () => {
    const { usuario } = renderizarConProveedores(<PantallaAsignarEntregas />);
    await screen.findByText(asignar.contador(2));
    await usuario.click(screen.getByRole("button", { name: /Entrega directa AM-0414/ }));
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(asignar.avisos.entregaDirecta("AM-0414")),
    );
    expect(await screen.findByText(asignar.contador(1))).toBeInTheDocument();
    expect(estadoDe("pedido-am-0414")).toBe("entregado");
  });

  it("Delivery abre la ventana, asigna al repartidor elegido y avisa", async () => {
    const { usuario } = renderizarConProveedores(<PantallaAsignarEntregas />);
    await screen.findByText(asignar.contador(2));
    await usuario.click(screen.getByRole("button", { name: /Delivery AM-0415/ }));
    const ventana = await screen.findByRole(
      "dialog",
      { name: asignar.ventana.titulo },
      { timeout: 5000 },
    );
    expect(within(ventana).getByText(asignar.ventana.texto("AM-0415"))).toBeInTheDocument();
    const boton = within(ventana).getByRole("button", { name: asignar.ventana.asignar });
    expect(boton).toBeDisabled();
    await usuario.click(await within(ventana).findByRole("radio", { name: "Jorge Ruiz" }));
    expect(boton).toBeEnabled();
    await usuario.click(boton);
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(
        asignar.avisos.asignado("AM-0415", "Jorge Ruiz"),
      ),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(estadoDe("pedido-am-0415")).toBe("en_camino");
    expect(await screen.findByText(asignar.contador(1))).toBeInTheDocument();
  });

  it("cada tarjeta muestra solo el botón de su tipo de entrega", async () => {
    renderizarConProveedores(<PantallaAsignarEntregas />);
    await screen.findByText(asignar.contador(2));
    expect(screen.getByRole("button", { name: /Entrega directa AM-0414/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Delivery AM-0414/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Delivery AM-0415/ })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Entrega directa AM-0415/ }),
    ).not.toBeInTheDocument();
  });

  it("Escape cierra la ventana sin asignar", async () => {
    const { usuario } = renderizarConProveedores(<PantallaAsignarEntregas />);
    await screen.findByText(asignar.contador(2));
    const estadoInicial = estadoDe("pedido-am-0415");
    await usuario.click(screen.getByRole("button", { name: /Delivery AM-0415/ }));
    await screen.findByRole("dialog", { name: asignar.ventana.titulo }, { timeout: 5000 });
    await usuario.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(estadoDe("pedido-am-0415")).toBe(estadoInicial);
  });

  it("si otra persona ya resolvió el pedido muestra el error y refresca", async () => {
    const { usuario } = renderizarConProveedores(<PantallaAsignarEntregas />);
    await screen.findByText(asignar.contador(2));
    servidorMock.entregas.entregaDirecta("pedido-am-0414");
    await usuario.click(screen.getByRole("button", { name: /Entrega directa AM-0414/ }));
    await waitFor(() => expect(useAvisos.getState().actual?.texto).toBe(asignar.avisos.error));
    expect(await screen.findByText(asignar.contador(1))).toBeInTheDocument();
  });

  it("sin pedidos listos muestra el texto del diseño", async () => {
    servidorMock.entregas.entregaDirecta("pedido-am-0414");
    servidorMock.entregas.entregaDirecta("pedido-am-0415");
    renderizarConProveedores(<PantallaAsignarEntregas />);
    expect(await screen.findByText(asignar.vacio)).toBeInTheDocument();
  });

  it("consulta los pedidos listos cada 15 segundos", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderizarConProveedores(<PantallaAsignarEntregas />);
    await screen.findByText(asignar.contador(2));
    servidorMock.sesion.cerrar();
    ingresarComo("cocinero@ambrosia.com");
    servidorMock.cocina.listo("pedido-am-0416");
    ingresarComo("administrador@ambrosia.com");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_100);
    });
    expect(await screen.findByText(asignar.contador(3))).toBeInTheDocument();
  });

  it("sin permiso muestra el estado de error", async () => {
    ingresarComo("repartidor1@ambrosia.com");
    renderizarConProveedores(<PantallaAsignarEntregas />);
    expect(await screen.findByText(asignar.errorCarga.titulo)).toBeInTheDocument();
  });

  it.each([375, 768, 1280, 1536])("se muestra completa a %i px", async (ancho) => {
    simularAncho(ancho);
    renderizarConProveedores(<PantallaAsignarEntregas />);
    expect(await screen.findByText(asignar.contador(2))).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });
});

describe("PantallaMisEntregas", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    useAvisos.setState({ actual: null });
    ingresarComo("repartidor1@ambrosia.com");
    simularAncho(375);
  });
  afterEach(() => restaurarAncho());

  it("muestra los indicadores y solo las entregas del repartidor", async () => {
    renderizarConProveedores(<PantallaMisEntregas />);
    const porEntregar = await screen.findByRole("region", { name: mias.indicadores.porEntregar });
    expect(within(porEntregar).getByText("1")).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: mias.indicadores.entregadosHoy })).getByText("1"),
    ).toBeInTheDocument();
    const tarjeta = screen.getByRole("article");
    expect(within(tarjeta).getByText(mias.tarjeta.pedido("AM-0413"))).toBeInTheDocument();
    expect(within(tarjeta).getByText(mias.tarjeta.enCamino)).toBeInTheDocument();
    expect(within(tarjeta).getByText("Ana Cruz")).toBeInTheDocument();
    expect(within(tarjeta).getByText("Calle Elías Aguirre 702, Chiclayo")).toBeInTheDocument();
    expect(within(tarjeta).getByText("Portón negro")).toBeInTheDocument();
    expect(screen.queryByText(/AM-0412/)).not.toBeInTheDocument();
  });

  it("Llamar es un enlace tel: con solo dígitos", async () => {
    renderizarConProveedores(<PantallaMisEntregas />);
    const enlace = await screen.findByRole("link", { name: mias.tarjeta.llamarA("Ana Cruz") });
    expect(enlace.getAttribute("href")).toMatch(/^tel:\+?\d{6,15}$/);
  });

  it("marcar entregado pide confirmación y avisa", async () => {
    const { usuario } = renderizarConProveedores(<PantallaMisEntregas />);
    await usuario.click(await screen.findByRole("button", { name: mias.tarjeta.marcarEntregado }));
    const confirmacion = await screen.findByRole("dialog", { name: mias.confirmacion.titulo });
    await usuario.click(
      within(confirmacion).getByRole("button", { name: mias.confirmacion.cancelar }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(estadoDe("pedido-am-0413")).toBe("en_camino");

    await usuario.click(screen.getByRole("button", { name: mias.tarjeta.marcarEntregado }));
    const otra = await screen.findByRole("dialog", { name: mias.confirmacion.titulo });
    await usuario.click(within(otra).getByRole("button", { name: mias.confirmacion.confirmar }));
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(mias.avisos.entregado("AM-0413")),
    );
    expect(await screen.findByText(mias.vacio)).toBeInTheDocument();
    expect(estadoDe("pedido-am-0413")).toBe("entregado");
  });

  it("sin entregas pendientes muestra el texto del diseño", async () => {
    ingresarComo("repartidor3@ambrosia.com");
    renderizarConProveedores(<PantallaMisEntregas />);
    expect(await screen.findByText(mias.vacio)).toBeInTheDocument();
  });

  it("al asignar un pedido en Asignar entregas aparece en las entregas de ese repartidor", async () => {
    servidorMock.sesion.cerrar();
    ingresarComo("administrador@ambrosia.com");
    servidorMock.entregas.asignar("pedido-am-0415", { repartidorId: "usuario-repartidor-2" });
    ingresarComo("repartidor2@ambrosia.com");
    renderizarConProveedores(<PantallaMisEntregas />);
    expect(await screen.findByText(mias.tarjeta.pedido("AM-0415"))).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("sin permiso muestra el estado de error", async () => {
    ingresarComo("administrador@ambrosia.com");
    renderizarConProveedores(<PantallaMisEntregas />);
    expect(await screen.findByText(mias.errorCarga.titulo)).toBeInTheDocument();
  });

  it.each([375, 768, 1280, 1536])("se muestra completa a %i px", async (ancho) => {
    simularAncho(ancho);
    renderizarConProveedores(<PantallaMisEntregas />);
    expect(await screen.findByText(mias.tarjeta.pedido("AM-0413"))).toBeInTheDocument();
  });
});
