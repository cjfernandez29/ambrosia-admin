import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crearErrorApi } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { leerDb } from "@/mock-server/db";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { textosCocina as textos } from "../../componentes/cocina.textos";
import { PantallaCocina } from "../../componentes/pantalla-cocina";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

function estadoDe(id: string) {
  return leerDb().pedidos.find((pedido) => pedido.id === id)?.estado;
}

function columna(nombre: string) {
  return screen.getByRole("region", { name: new RegExp(`^${nombre}:`) });
}

describe("PantallaCocina", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    useAvisos.setState({ actual: null });
    ingresarComo("cocinero@ambrosia.com");
    simularAncho(1536);
  });
  afterEach(() => {
    restaurarAncho();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("mientras carga muestra el esqueleto de las columnas", async () => {
    renderizarConProveedores(<PantallaCocina />);
    const esqueleto = screen.getByRole("status", { name: textos.cargando });
    expect(within(esqueleto).getAllByTestId("esqueleto-tarjeta")).toHaveLength(4);
    await screen.findByRole("region", { name: "Por preparar: 2" });
    expect(screen.queryByRole("status", { name: textos.cargando })).not.toBeInTheDocument();
  });

  it("muestra el Kanban con las tres columnas y sus contadores", async () => {
    renderizarConProveedores(<PantallaCocina />);
    expect(await screen.findByRole("region", { name: "Por preparar: 2" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "En cocina: 2" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Listo: 2" })).toBeInTheDocument();
    expect(
      within(columna("Por preparar")).getByRole("heading", { name: /AM-0419 · 12:30 – 1:00/ }),
    ).toBeInTheDocument();
  });

  it("la tarjeta muestra las porciones en g y ml sin abrir el detalle", async () => {
    const { usuario } = renderizarConProveedores(<PantallaCocina />);
    await screen.findByRole("region", { name: "Por preparar: 2" });
    const tarjeta = screen.getByText(/AM-0419 · 12:30 – 1:00/).closest("article")!;
    expect(within(tarjeta).getByText(/ALERGIA/)).toHaveTextContent("Huevo");
    expect(within(tarjeta).getByText(/Pescado a la plancha · 220 g/)).toBeInTheDocument();
    expect(within(tarjeta).getByText(/Camote sancochado · 140 g/)).toBeInTheDocument();
    expect(within(tarjeta).getByText(/Limonada con stevia · 250 ml/)).toBeInTheDocument();
    expect(within(tarjeta).queryByText("Sin sal, por favor.")).not.toBeInTheDocument();
    await usuario.click(within(tarjeta).getByRole("button", { name: textos.tarjeta.verDetalle }));
    expect(within(tarjeta).getByText("Sin sal, por favor.")).toBeInTheDocument();
  });

  it("Empezar mueve el pedido a «En cocina» y avisa", async () => {
    const { usuario } = renderizarConProveedores(<PantallaCocina />);
    await usuario.click(await screen.findByRole("button", { name: /Empezar AM-0419/ }));
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.avisos.empezado("AM-0419")),
    );
    await waitFor(() =>
      expect(
        within(columna("En cocina")).getByRole("heading", { name: /AM-0419/ }),
      ).toBeInTheDocument(),
    );
    expect(estadoDe("pedido-am-0419")).toBe("en_cocina");
  });

  it("si el servidor rechaza Empezar, el pedido vuelve a «Por preparar» y avisa", async () => {
    vi.spyOn(servidorMock.cocina, "empezar").mockImplementation(() => {
      throw crearErrorApi("CONFLICTO", "Otro cocinero ya lo empezó.");
    });
    const { usuario } = renderizarConProveedores(<PantallaCocina />);
    await usuario.click(await screen.findByRole("button", { name: /Empezar AM-0419/ }));
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.avisos.error),
    );
    expect(
      within(columna("Por preparar")).getByRole("heading", { name: /AM-0419/ }),
    ).toBeInTheDocument();
    expect(estadoDe("pedido-am-0419")).toBe("recibido");
  });

  it("Marcar listo mueve el pedido a «Listo» y habilita la etiqueta", async () => {
    const { usuario } = renderizarConProveedores(<PantallaCocina />);
    await usuario.click(await screen.findByRole("button", { name: /Marcar listo AM-0417/ }));
    await waitFor(() =>
      expect(
        within(columna("Listo")).getByRole("heading", { name: /AM-0417/ }),
      ).toBeInTheDocument(),
    );
    expect(
      within(columna("Listo")).getByRole("button", { name: /Etiqueta AM-0417/ }),
    ).toBeInTheDocument();
    expect(
      within(columna("Listo")).queryByRole("button", { name: /Marcar listo/ }),
    ).not.toBeInTheDocument();
  });

  it("arrastrar de «Por preparar» a «Listo» lo marca listo de inmediato", async () => {
    renderizarConProveedores(<PantallaCocina />);
    await screen.findByRole("region", { name: "Por preparar: 2" });
    const tarjeta = within(columna("Por preparar"))
      .getByRole("heading", { name: /AM-0419/ })
      .closest("[draggable]")!;
    expect(tarjeta).toHaveAttribute("draggable", "true");
    const datos = { setData: vi.fn(), effectAllowed: "", dropEffect: "" };
    fireEvent.dragStart(tarjeta, { dataTransfer: datos });
    fireEvent.dragOver(columna("Listo"), { dataTransfer: datos });
    fireEvent.drop(columna("Listo"), { dataTransfer: datos });
    await waitFor(() =>
      expect(
        within(columna("Listo")).getByRole("heading", { name: /AM-0419/ }),
      ).toBeInTheDocument(),
    );
    expect(useAvisos.getState().actual?.texto).toBe(textos.avisos.listo("AM-0419"));
  });

  it("las tarjetas de «Listo» no se arrastran", async () => {
    renderizarConProveedores(<PantallaCocina />);
    await screen.findByRole("region", { name: "Listo: 2" });
    const tarjeta = within(columna("Listo")).getAllByRole("article")[0]!.closest("[draggable]")!;
    expect(tarjeta).toHaveAttribute("draggable", "false");
  });

  it("se puede plegar una columna", async () => {
    const { usuario } = renderizarConProveedores(<PantallaCocina />);
    await screen.findByRole("region", { name: "Por preparar: 2" });
    await usuario.click(
      screen.getByRole("button", { name: textos.columna.plegar("Por preparar") }),
    );
    expect(
      within(columna("Por preparar")).queryByRole("heading", { name: /AM-0419/ }),
    ).not.toBeInTheDocument();
    await usuario.click(
      screen.getByRole("button", { name: textos.columna.desplegar("Por preparar") }),
    );
    expect(
      within(columna("Por preparar")).getByRole("heading", { name: /AM-0419/ }),
    ).toBeInTheDocument();
  });

  it("filtra por franja", async () => {
    const { usuario } = renderizarConProveedores(<PantallaCocina />);
    await screen.findByRole("region", { name: "Por preparar: 2" });
    await usuario.click(screen.getByRole("button", { name: /^12:00 – 12:30/ }));
    expect(await screen.findByRole("region", { name: "Por preparar: 1" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /AM-0419/ })).not.toBeInTheDocument();
  });

  it("la vista de tabla muestra las columnas del diseño y las acciones", async () => {
    const { usuario } = renderizarConProveedores(<PantallaCocina />);
    await screen.findByRole("region", { name: "Por preparar: 2" });
    await usuario.click(screen.getByRole("radio", { name: textos.vista.tabla }));
    const tabla = await screen.findByRole("table", { name: textos.tabla.titulo });
    for (const columnaTabla of Object.values(textos.tabla.columnas)) {
      expect(within(tabla).getByRole("columnheader", { name: columnaTabla })).toBeInTheDocument();
    }
    expect(within(tabla).getAllByRole("row")).toHaveLength(7);
    const empezar = within(tabla).getByRole("button", {
      name: textos.acciones.empezarPedido("AM-0419"),
    });
    const listo = within(tabla).getByRole("button", {
      name: textos.acciones.listoPedido("AM-0417"),
    });
    const etiqueta = within(tabla).getAllByRole("button", { name: /^Etiqueta AM-/ })[0]!;
    expect(empezar).toHaveClass("MuiButton-colorPrimary");
    expect(listo).toHaveClass("MuiButton-colorSuccess");
    expect(etiqueta).toHaveClass("MuiButton-colorSecondary");
    expect(within(tabla).getAllByText(textos.columnas.en_cocina).length).toBeGreaterThan(0);
    await usuario.click(
      within(tabla).getByRole("button", { name: textos.acciones.empezarPedido("AM-0419") }),
    );
    await waitFor(() => expect(estadoDe("pedido-am-0419")).toBe("en_cocina"));
  });

  it("la etiqueta muestra el contenido y llama a imprimir", async () => {
    const imprimir = vi.spyOn(window, "print").mockImplementation(() => {});
    const { usuario } = renderizarConProveedores(<PantallaCocina />);
    await usuario.click(await screen.findByRole("button", { name: /Etiqueta AM-0415/ }));
    const ventana = await screen.findByRole("dialog", { name: textos.etiqueta.titulo });
    expect(await within(ventana).findByText("Sofía Mendoza")).toBeInTheDocument();
    expect(within(ventana).getByText(textos.etiqueta.marca)).toBeInTheDocument();
    expect(within(ventana).getByText("AM-0415")).toBeInTheDocument();
    expect(within(ventana).getByText("Av. Sáenz Peña 321, Chiclayo")).toBeInTheDocument();
    expect(within(ventana).getByText("Ref.: Edificio azul, piso 2")).toBeInTheDocument();
    expect(within(ventana).getByText(/Frutos secos/)).toBeInTheDocument();
    expect(within(ventana).getByText("Entregar en recepción.")).toBeInTheDocument();
    expect(within(ventana).getByText("Pescado a la plancha · 210 g")).toBeInTheDocument();
    await usuario.click(within(ventana).getByRole("button", { name: textos.etiqueta.imprimir }));
    expect(imprimir).toHaveBeenCalledTimes(1);
    await usuario.click(
      within(ventana).getAllByRole("button", { name: textos.etiqueta.cerrar })[1]!,
    );
  });

  it("consulta los pedidos cada 15 segundos", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderizarConProveedores(<PantallaCocina />);
    await screen.findByRole("region", { name: "Por preparar: 2" });
    servidorMock.sesion.cerrar();
    ingresarComo("administrador@ambrosia.com");
    servidorMock.pagos.confirmar("pedido-am-0421");
    ingresarComo("cocinero@ambrosia.com");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_100);
    });
    expect(await screen.findByRole("region", { name: "Por preparar: 3" })).toBeInTheDocument();
  });

  it("sin permiso muestra el estado de error", async () => {
    ingresarComo("repartidor1@ambrosia.com");
    renderizarConProveedores(<PantallaCocina />);
    expect(await screen.findByText(textos.errorCarga.titulo)).toBeInTheDocument();
  });

  it.each([375, 768, 1280, 1536])("se muestra completa a %i px", async (ancho) => {
    simularAncho(ancho);
    renderizarConProveedores(<PantallaCocina />);
    expect(await screen.findByRole("region", { name: "Listo: 2" })).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(6);
  });
});
