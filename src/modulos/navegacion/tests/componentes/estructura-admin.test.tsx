import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContenedorPantalla } from "@/shared/componentes";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { EstructuraAdmin } from "../../componentes/estructura-admin";
import { textosNavegacion } from "../../componentes/navegacion.textos";
import type { ContadoresMenu } from "../../componentes/secciones-navegacion";
import { dobles, reiniciarDobles } from "./dobles";

vi.mock("next/navigation", async () => (await import("./dobles")).moduloNavegacionFalso());
vi.mock("@/modulos/autenticacion", async (original) =>
  (await import("./dobles")).moduloAutenticacionFalso(original),
);

function Pagina({ contadores = null }: { contadores?: ContadoresMenu | null }) {
  return (
    <EstructuraAdmin contadores={contadores}>
      <ContenedorPantalla>
        <p>Contenido de la página</p>
      </ContenedorPantalla>
    </EstructuraAdmin>
  );
}

function navegacionPrincipal() {
  return screen.getByRole("navigation", { name: textosNavegacion.navegacionPrincipal });
}

function etiquetasDelMenu() {
  return within(navegacionPrincipal())
    .getAllByRole("listitem")
    .map((item) => item.textContent);
}

function botonMenu() {
  return screen.getByRole("button", { name: /Abrir el menú|Cerrar el menú/ });
}

describe("EstructuraAdmin", () => {
  beforeEach(() => {
    reiniciarDobles();
    useAvisos.setState({ actual: null });
  });
  afterEach(restaurarAncho);

  it.each([1280, 1536])(
    "en escritorio (%i px) hay menú lateral fijo con el pie del usuario",
    (ancho) => {
      simularAncho(ancho);
      renderizarConProveedores(<Pagina />);
      const lateral = screen.getByTestId("menu-lateral");
      expect(screen.queryByTestId("barra-superior")).not.toBeInTheDocument();
      expect(within(lateral).getByText("Ana Castillo")).toBeInTheDocument();
      expect(within(lateral).getByText("Administrador · Nutricionista")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(etiquetasDelMenu()).toHaveLength(12);
    },
  );

  it("en tablet (768 px) las secciones van en una fila dentro de la barra superior", () => {
    simularAncho(768);
    renderizarConProveedores(<Pagina />);
    const barra = screen.getByTestId("barra-superior");
    expect(screen.queryByTestId("menu-lateral")).not.toBeInTheDocument();
    expect(within(barra).getByRole("navigation")).toBeInTheDocument();
    expect(
      within(barra).getByRole("button", { name: textosNavegacion.cerrarSesion.boton }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: textosNavegacion.abrirMenu }),
    ).not.toBeInTheDocument();
  });

  it("en celular (375 px) hay barra de 56 px con ☰ y el menú empieza cerrado", () => {
    simularAncho(375);
    renderizarConProveedores(<Pagina />);
    expect(screen.getByTestId("barra-superior")).toBeInTheDocument();
    expect(botonMenu()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByTestId("menu-desplegable")).not.toBeInTheDocument();
    expect(screen.getByText("Contenido de la página")).toBeInTheDocument();
  });

  it("el cocinero ve solo Cocina y Producción; el repartidor solo Mis entregas", () => {
    simularAncho(1280);
    reiniciarDobles("cocinero", "/cocina");
    const { unmount } = renderizarConProveedores(<Pagina />);
    expect(etiquetasDelMenu()).toEqual(["Cocina", "Producción del día"]);
    expect(screen.getByText("Cocinero")).toBeInTheDocument();
    unmount();
    reiniciarDobles("repartidor", "/mis-entregas");
    renderizarConProveedores(<Pagina />);
    expect(etiquetasDelMenu()).toEqual(["Mis entregas"]);
    expect(screen.getByRole("link", { name: "Mis entregas" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("el detalle de un pedido activa Pedidos", () => {
    simularAncho(1280);
    reiniciarDobles("administrador", "/pedidos/pedido-am-0142");
    renderizarConProveedores(<Pagina />);
    expect(screen.getByRole("link", { name: "Pedidos" })).toHaveAttribute("aria-current", "page");
  });

  it("muestra las insignias solo con contadores mayores a cero", () => {
    simularAncho(1280);
    const { rerender } = renderizarConProveedores(<Pagina />);
    expect(screen.queryByRole("status", { name: /pagos por confirmar/ })).not.toBeInTheDocument();
    rerender(<Pagina contadores={{ pagosPorConfirmar: 3, porPreparar: 0 }} />);
    expect(screen.getByRole("status", { name: "3 pagos por confirmar" })).toHaveTextContent("3");
    expect(screen.queryByRole("status", { name: /por preparar/ })).not.toBeInTheDocument();
  });

  it("Suscripciones está bloqueada: no navega y avisa que estará disponible pronto", async () => {
    simularAncho(1280);
    const { usuario } = renderizarConProveedores(<Pagina />);
    expect(screen.queryByRole("link", { name: /Suscripciones/ })).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: /Suscripciones/ }));
    expect(useAvisos.getState().actual?.texto).toBe(textosNavegacion.avisoBloqueada.suscripciones);
  });

  it("el menú desplegable abre con ☰, mueve el foco y cierra con Escape devolviendo el foco", async () => {
    simularAncho(375);
    const { usuario } = renderizarConProveedores(<Pagina />);
    await usuario.click(botonMenu());
    const panel = await screen.findByTestId("menu-desplegable");
    expect(botonMenu()).toHaveAttribute("aria-expanded", "true");
    expect(within(panel).getByText("Ana Castillo")).toBeInTheDocument();
    await waitFor(() =>
      expect(within(panel).getByRole("link", { name: "Dashboard" })).toHaveFocus(),
    );
    await usuario.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByTestId("menu-desplegable")).not.toBeInTheDocument());
    expect(botonMenu()).toHaveFocus();
  });

  it("el menú desplegable cierra con ✕ y al elegir una sección", async () => {
    simularAncho(375);
    const { usuario } = renderizarConProveedores(<Pagina />);
    await usuario.click(botonMenu());
    await usuario.click(screen.getByRole("button", { name: textosNavegacion.cerrarMenu }));
    expect(screen.queryByTestId("menu-desplegable")).not.toBeInTheDocument();
    expect(botonMenu()).toHaveFocus();
    await usuario.click(botonMenu());
    const panel = await screen.findByTestId("menu-desplegable");
    await usuario.click(within(panel).getByRole("link", { name: "Pedidos" }));
    await waitFor(() => expect(screen.queryByTestId("menu-desplegable")).not.toBeInTheDocument());
  });

  it("el menú desplegable cierra si cambia la ruta", async () => {
    simularAncho(375);
    const { usuario, rerender } = renderizarConProveedores(<Pagina />);
    await usuario.click(botonMenu());
    await screen.findByTestId("menu-desplegable");
    dobles.ruta = "/pedidos";
    rerender(<Pagina />);
    await waitFor(() => expect(screen.queryByTestId("menu-desplegable")).not.toBeInTheDocument());
  });

  it("cerrar sesión pide confirmación; cancelar no cierra y confirmar sí", async () => {
    simularAncho(1280);
    const { usuario } = renderizarConProveedores(<Pagina />);
    const textos = textosNavegacion.cerrarSesion;
    await usuario.click(screen.getByRole("button", { name: textos.boton }));
    await usuario.click(await screen.findByRole("button", { name: textos.cancelar }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(dobles.cerrarSesion).not.toHaveBeenCalled();
    await usuario.click(screen.getByRole("button", { name: textos.boton }));
    const confirmacion = await screen.findByRole("dialog", { name: textos.titulo });
    await usuario.click(within(confirmacion).getByRole("button", { name: textos.confirmar }));
    expect(dobles.cerrarSesion).toHaveBeenCalledOnce();
  });

  it("Saltar al contenido es lo primero con Tab y lleva el foco a #contenido", async () => {
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<Pagina />);
    await usuario.tab();
    expect(screen.getByRole("link", { name: textosNavegacion.saltarAlContenido })).toHaveFocus();
    await usuario.keyboard("{Enter}");
    expect(document.getElementById("contenido")).toHaveFocus();
  });

  it("sin usuario no pinta nada (RequiereSesion se encarga)", () => {
    simularAncho(1280);
    reiniciarDobles(null);
    const { container } = renderizarConProveedores(<Pagina />);
    expect(container).toBeEmptyDOMElement();
  });
});
