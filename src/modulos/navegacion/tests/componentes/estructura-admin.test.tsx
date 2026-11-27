import { screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContenedorPantalla, EncabezadoAdmin } from "@/shared/componentes";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { visibleEnAncho } from "@/shared/tests/setup/visible-en-ancho";
import { ProveedorContadoresMenu } from "../../componentes/contexto-contadores";
import { EstructuraAdmin } from "../../componentes/estructura-admin";
import { textosNavegacion } from "../../componentes/navegacion.textos";
import type { ContadoresMenu } from "../../componentes/secciones-navegacion";
import { dobles, reiniciarDobles } from "./dobles";

vi.mock("next/navigation", async () => (await import("./dobles")).moduloNavegacionFalso());
vi.mock("@/modulos/autenticacion", async (original) =>
  (await import("./dobles")).moduloAutenticacionFalso(original),
);

const OCULTOS = { hidden: true } as const;

function Pagina({ contadores = null }: { contadores?: ContadoresMenu | null }) {
  return (
    <ProveedorContadoresMenu contadores={contadores}>
      <EstructuraAdmin>
        <ContenedorPantalla>
          <p>Contenido de la página</p>
        </ContenedorPantalla>
      </EstructuraAdmin>
    </ProveedorContadoresMenu>
  );
}

const ENTRADAS_ADMINISTRADOR = [
  "Dashboard",
  "Pedidos",
  "Cocina",
  "Entregas",
  "Catálogo",
  "Clientes",
  "Administración",
];

function lateral() {
  return screen.getByTestId("menu-lateral");
}

function entradasPrincipales(raiz: HTMLElement) {
  const nav = within(raiz).getByRole("navigation", OCULTOS);
  const lista = nav.querySelector("ul");
  return Array.from(lista?.children ?? []).map((item) => item.firstElementChild?.textContent);
}

function grupo(nombre: string, raiz: HTMLElement = lateral()) {
  return within(raiz).getByRole("button", { ...OCULTOS, name: new RegExp(`^${nombre}`) });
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

  it.each([1350, 1536])(
    "en %i px se ve el menú lateral fijo agrupado y el usuario fuera del menú",
    (ancho) => {
      simularAncho(ancho);
      renderizarConProveedores(<Pagina />);
      expect(visibleEnAncho(lateral(), ancho)).toBe(true);
      expect(visibleEnAncho(screen.getByTestId("barra-superior"), ancho)).toBe(false);
      expect(within(lateral()).queryByText("Ana Castillo")).not.toBeInTheDocument();
      const arriba = screen.getByTestId("usuario-sin-encabezado");
      expect(visibleEnAncho(arriba, ancho)).toBe(true);
      expect(within(arriba).getByText("Ana Castillo")).toBeInTheDocument();
      expect(within(arriba).getByText("Administrador")).toBeInTheDocument();
      expect(
        within(lateral()).getByRole("link", { ...OCULTOS, name: "Dashboard" }),
      ).toHaveAttribute("aria-current", "page");
      expect(entradasPrincipales(lateral())).toEqual(ENTRADAS_ADMINISTRADOR);
    },
  );

  it("en 1536 px el usuario va en el encabezado, a la derecha de la fecha", () => {
    simularAncho(1536);
    renderizarConProveedores(
      <EstructuraAdmin>
        <ContenedorPantalla>
          <EncabezadoAdmin titulo="Mi perfil" fecha={new Date("2026-11-24T12:00:00-05:00")} />
        </ContenedorPantalla>
      </EstructuraAdmin>,
    );
    expect(screen.queryByTestId("usuario-sin-encabezado")).not.toBeInTheDocument();
    const encabezado = screen.getByRole("heading", { name: "Mi perfil" }).closest("header");
    expect(encabezado).not.toBeNull();
    const fecha = within(encabezado as HTMLElement).getByText("Martes 24 de noviembre");
    const boton = within(encabezado as HTMLElement).getByRole("button", {
      ...OCULTOS,
      name: textosNavegacion.menuUsuario.abrir("Ana Castillo"),
    });
    expect(fecha.compareDocumentPosition(boton)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(visibleEnAncho(boton, 1536)).toBe(true);
    expect(visibleEnAncho(boton, 1349)).toBe(false);
  });

  it("los grupos son un acordeón: se abre uno a la vez y empieza abierto el de la ruta", async () => {
    simularAncho(1536);
    reiniciarDobles("administrador", "/pagos");
    const { usuario } = renderizarConProveedores(<Pagina />);
    expect(grupo("Pedidos")).toHaveAttribute("aria-expanded", "true");
    expect(
      within(lateral()).getByRole("link", { ...OCULTOS, name: /Pagos por confirmar/ }),
    ).toHaveAttribute("aria-current", "page");
    await usuario.click(grupo("Cocina"));
    expect(grupo("Cocina")).toHaveAttribute("aria-expanded", "true");
    expect(grupo("Pedidos")).toHaveAttribute("aria-expanded", "false");
    expect(
      within(lateral()).getAllByRole("button", { ...OCULTOS, expanded: true }),
    ).toHaveLength(1);
    await usuario.click(grupo("Cocina"));
    expect(
      within(lateral()).queryAllByRole("button", { ...OCULTOS, expanded: true }),
    ).toHaveLength(0);
  });

  it("en 1349 px se ve la barra superior con ☰ y no el menú lateral", () => {
    simularAncho(1349);
    renderizarConProveedores(<Pagina />);
    expect(visibleEnAncho(screen.getByTestId("barra-superior"), 1349)).toBe(true);
    expect(visibleEnAncho(lateral(), 1349)).toBe(false);
    expect(botonMenu()).toHaveAttribute("aria-expanded", "false");
  });

  it("el contenido no se vuelve a montar al cruzar el ancho del menú lateral", () => {
    const montajes = vi.fn();
    function Contenido() {
      useState(() => {
        montajes();
        return null;
      });
      return <p>Contenido</p>;
    }
    simularAncho(375);
    const { rerender } = renderizarConProveedores(
      <EstructuraAdmin>
        <Contenido />
      </EstructuraAdmin>,
    );
    simularAncho(1536);
    rerender(
      <EstructuraAdmin>
        <Contenido />
      </EstructuraAdmin>,
    );
    expect(montajes).toHaveBeenCalledOnce();
  });

  it("en 2xl Cerrar sesión va al final, después de Configuración", async () => {
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<Pagina />);
    await usuario.click(grupo("Administración"));
    const configuracion = within(lateral()).getByRole("link", {
      ...OCULTOS,
      name: "Configuración",
    });
    const cerrar = within(lateral()).getByRole("button", {
      ...OCULTOS,
      name: textosNavegacion.cerrarSesion.boton,
    });
    expect(configuracion.compareDocumentPosition(cerrar)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(
      within(lateral()).getAllByRole("button", { ...OCULTOS, name: /Cerrar sesión/ }),
    ).toHaveLength(1);
  });

  it.each([768, 1280])(
    "en %i px hay barra superior con usuario y ☰, sin menú lateral ni secciones en fila",
    async (ancho) => {
      simularAncho(ancho);
      const { usuario } = renderizarConProveedores(<Pagina />);
      const barra = screen.getByTestId("barra-superior");
      expect(visibleEnAncho(lateral(), ancho)).toBe(false);
      expect(within(barra).queryByRole("navigation")).not.toBeInTheDocument();
      expect(visibleEnAncho(within(barra).getByText("Ana Castillo"), ancho)).toBe(true);
      expect(within(barra).getByText("Administrador")).toBeInTheDocument();
      expect(botonMenu()).toHaveAttribute("aria-expanded", "false");
      await usuario.click(botonMenu());
      const panel = await screen.findByTestId("menu-desplegable");
      expect(visibleEnAncho(panel, ancho)).toBe(true);
      expect(entradasPrincipales(panel)).toEqual(ENTRADAS_ADMINISTRADOR);
      expect(
        within(panel).getByRole("button", { name: textosNavegacion.cerrarSesion.boton }),
      ).toBeInTheDocument();
    },
  );

  it("en celular (375 px) hay barra con avatar y ☰ y el menú empieza cerrado", () => {
    simularAncho(375);
    renderizarConProveedores(<Pagina />);
    const barra = screen.getByTestId("barra-superior");
    expect(
      within(barra).getByRole("button", {
        name: textosNavegacion.menuUsuario.abrir("Ana Castillo"),
      }),
    ).toBeInTheDocument();
    expect(visibleEnAncho(within(barra).getByTestId("usuario-compacto"), 375)).toBe(true);
    expect(visibleEnAncho(within(barra).getByText("Ana Castillo"), 375)).toBe(false);
    expect(botonMenu()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByTestId("menu-desplegable")).not.toBeInTheDocument();
    expect(screen.getByText("Contenido de la página")).toBeInTheDocument();
  });

  it.each([375, 1280, 1536])(
    "en %i px el menú de usuario abre Mi perfil y Cerrar sesión",
    async (ancho) => {
      simularAncho(ancho);
      const { usuario } = renderizarConProveedores(<Pagina />);
      const disparador = screen.getByRole("button", {
        name: textosNavegacion.menuUsuario.abrir("Ana Castillo"),
      });
      expect(disparador).toHaveAttribute("aria-expanded", "false");
      await usuario.click(disparador);
      const opciones = await screen.findByRole("menu");
      expect(disparador).toHaveAttribute("aria-expanded", "true");
      expect(
        within(opciones).getByRole("menuitem", { name: textosNavegacion.menuUsuario.miPerfil }),
      ).toHaveAttribute("href", "/mi-perfil");
      await usuario.click(
        within(opciones).getByRole("menuitem", {
          name: textosNavegacion.menuUsuario.cerrarSesion,
        }),
      );
      const confirmacion = await screen.findByRole("dialog", {
        name: textosNavegacion.cerrarSesion.titulo,
      });
      await usuario.click(
        within(confirmacion).getByRole("button", {
          name: textosNavegacion.cerrarSesion.confirmar,
        }),
      );
      expect(dobles.cerrarSesion).toHaveBeenCalledOnce();
    },
  );

  it("el cocinero ve solo Cocina y Producción; el repartidor solo Mis entregas", () => {
    simularAncho(1536);
    reiniciarDobles("cocinero", "/cocina");
    const { unmount } = renderizarConProveedores(<Pagina />);
    expect(entradasPrincipales(lateral())).toEqual(["Cocina"]);
    expect(
      within(lateral()).getByRole("link", { ...OCULTOS, name: /^Cocina/ }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(lateral()).getByRole("link", { ...OCULTOS, name: "Producción del día" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Cocinero").length).toBeGreaterThan(0);
    unmount();
    reiniciarDobles("repartidor", "/mis-entregas");
    renderizarConProveedores(<Pagina />);
    expect(entradasPrincipales(lateral())).toEqual(["Entregas"]);
    expect(
      within(lateral()).getByRole("link", { ...OCULTOS, name: "Mis entregas" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("el detalle de un pedido activa Pedidos", () => {
    simularAncho(1536);
    reiniciarDobles("administrador", "/pedidos/pedido-am-0142");
    renderizarConProveedores(<Pagina />);
    expect(
      within(lateral()).getByRole("link", { ...OCULTOS, name: "Pedidos" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("muestra las insignias solo con contadores mayores a cero; el grupo cerrado suma las suyas", async () => {
    simularAncho(1536);
    const { rerender, usuario } = renderizarConProveedores(<Pagina />);
    expect(within(lateral()).queryByRole("status", OCULTOS)).not.toBeInTheDocument();
    rerender(<Pagina contadores={{ pagosPorConfirmar: 3, porPreparar: 0 }} />);
    expect(
      within(grupo("Pedidos")).getByRole("status", {
        ...OCULTOS,
        name: `3 ${textosNavegacion.avisosDelGrupo}`,
      }),
    ).toHaveTextContent("3");
    expect(within(grupo("Cocina")).queryByRole("status", OCULTOS)).not.toBeInTheDocument();
    await usuario.click(grupo("Pedidos"));
    expect(
      within(lateral()).getByRole("status", { ...OCULTOS, name: "3 pagos por confirmar" }),
    ).toHaveTextContent("3");
    expect(within(grupo("Pedidos")).queryByRole("status", OCULTOS)).not.toBeInTheDocument();
  });

  it("Suscripciones está bloqueada: no navega y avisa que estará disponible pronto", async () => {
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<Pagina />);
    await usuario.click(grupo("Clientes"));
    expect(
      within(lateral()).queryByRole("link", { ...OCULTOS, name: /Suscripciones/ }),
    ).not.toBeInTheDocument();
    await usuario.click(
      within(lateral()).getByRole("button", { ...OCULTOS, name: /Suscripciones/ }),
    );
    expect(useAvisos.getState().actual?.texto).toBe(textosNavegacion.avisoBloqueada.suscripciones);
  });

  it("el menú desplegable abre con ☰, mueve el foco y cierra con Escape devolviendo el foco", async () => {
    simularAncho(375);
    const { usuario } = renderizarConProveedores(<Pagina />);
    await usuario.click(botonMenu());
    const panel = await screen.findByTestId("menu-desplegable");
    expect(botonMenu()).toHaveAttribute("aria-expanded", "true");
    expect(within(panel).queryByText("Ana Castillo")).not.toBeInTheDocument();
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
    await usuario.click(grupo("Pedidos", panel));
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
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<Pagina />);
    const textos = textosNavegacion.cerrarSesion;
    const boton = () => within(lateral()).getByRole("button", { ...OCULTOS, name: textos.boton });
    await usuario.click(boton());
    await usuario.click(await screen.findByRole("button", { name: textos.cancelar }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(dobles.cerrarSesion).not.toHaveBeenCalled();
    await usuario.click(boton());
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
    simularAncho(1536);
    reiniciarDobles(null);
    const { container } = renderizarConProveedores(<Pagina />);
    expect(container).toBeEmptyDOMElement();
  });
});
