import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crearErrorApi } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { textosClientes as textos } from "../../componentes/clientes.textos";
import { PantallaClientes } from "../../componentes/pantalla-clientes";
import { PantallaFichaCliente } from "../../componentes/pantalla-ficha-cliente";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("pantallas de clientes", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("administrador@ambrosia.com");
  });
  afterEach(() => {
    restaurarAncho();
    vi.restoreAllMocks();
  });

  describe("PantallaClientes", () => {
    it("muestra la tabla con las columnas del diseño", async () => {
      simularAncho(1536);
      renderizarConProveedores(<PantallaClientes />);
      expect(await screen.findByText("Miguel Quispe")).toBeInTheDocument();
      for (const columna of Object.values(textos.tabla.columnas)) {
        expect(screen.getByRole("columnheader", { name: columna })).toBeInTheDocument();
      }
      expect(screen.getAllByText(/^Hecho/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(textos.tabla.controlPendiente).length).toBeGreaterThan(0);
    });

    it("cada fila lleva a la ficha del cliente", async () => {
      renderizarConProveedores(<PantallaClientes />);
      const enlace = await screen.findByRole("link", {
        name: textos.tabla.verCliente("Miguel Quispe"),
      });
      expect(enlace).toHaveAttribute("href", "/clientes/cliente-miguel-quispe");
    });

    it("busca por nombre y muestra el vacío si no hay resultados", async () => {
      const { usuario } = renderizarConProveedores(<PantallaClientes />);
      await screen.findByText("Miguel Quispe");
      const buscador = screen.getByRole("searchbox", { name: textos.buscador.etiqueta });
      await usuario.type(buscador, "lopez");
      await waitFor(() => expect(screen.queryByText("Miguel Quispe")).not.toBeInTheDocument());
      expect(screen.getByText("María López")).toBeInTheDocument();
      await usuario.clear(buscador);
      await usuario.type(buscador, "zzz");
      expect(await screen.findByText(textos.vacio.sinResultados)).toBeInTheDocument();
    });

    it("en celular solo muestra cliente y ver", async () => {
      simularAncho(375);
      renderizarConProveedores(<PantallaClientes />);
      await screen.findByText("Miguel Quispe");
      expect(screen.getAllByRole("columnheader")).toHaveLength(2);
    });

    it("sin permiso muestra el estado de error", async () => {
      ingresarComo("repartidor1@ambrosia.com");
      renderizarConProveedores(<PantallaClientes />);
      expect(await screen.findByText(textos.errorCarga.titulo)).toBeInTheDocument();
    });
  });

  describe("PantallaFichaCliente", () => {
    it("muestra datos, alergias, no le gusta y control de hoy", async () => {
      renderizarConProveedores(<PantallaFichaCliente id="cliente-carlos-ramirez" />);
      expect(await screen.findByRole("heading", { name: "Carlos Ramírez" })).toBeInTheDocument();
      expect(screen.getByText(/Cliente desde 14 ago 2026/)).toBeInTheDocument();
      expect(screen.getByText(/Maní/)).toBeInTheDocument();
      expect(screen.getByText("Hígado")).toBeInTheDocument();
      expect(screen.getByText("Cebolla cruda")).toBeInTheDocument();
      expect(screen.getByText(textos.ficha.controlHecho(650))).toBeInTheDocument();
      expect(screen.getByText("175 cm")).toBeInTheDocument();
    });

    it("las pestañas muestran comentarios y el historial con «Ver más»", async () => {
      const { usuario } = renderizarConProveedores(
        <PantallaFichaCliente id="cliente-carlos-ramirez" />,
      );
      const panel = await screen.findByRole("tabpanel");
      expect(
        await within(panel).findByText("Pidió menos sal en el plato de fondo."),
      ).toBeInTheDocument();
      expect(within(panel).getAllByRole("listitem")).toHaveLength(5);
      await usuario.click(within(panel).getByRole("button", { name: textos.ficha.verMas }));
      await waitFor(() => expect(within(panel).getAllByRole("listitem")).toHaveLength(6));
      expect(
        within(panel).queryByRole("button", { name: textos.ficha.verMas }),
      ).not.toBeInTheDocument();

      await usuario.click(screen.getByRole("tab", { name: textos.ficha.historial }));
      const historial = await screen.findByRole("tabpanel");
      expect((await within(historial).findAllByText(/^AM-/)).length).toBeGreaterThan(0);
      expect(within(historial).getAllByRole("listitem")).toHaveLength(5);
      await usuario.click(within(historial).getByRole("button", { name: textos.ficha.verMas }));
      await waitFor(() => expect(within(historial).getAllByRole("listitem")).toHaveLength(7));
    });

    it("sin comentarios ni pedidos muestra los textos vacíos", async () => {
      const { usuario } = renderizarConProveedores(
        <PantallaFichaCliente id="cliente-valeria-rojas" />,
      );
      expect(await screen.findByText(textos.ficha.sinComentarios)).toBeInTheDocument();
      await usuario.click(screen.getByRole("tab", { name: textos.ficha.historial }));
      expect(await screen.findByText(textos.ficha.sinHistorial)).toBeInTheDocument();
    });

    it("pide los comentarios con el id de la ruta sin esperar la ficha", async () => {
      const comentarios = vi.spyOn(servidorMock.clientes, "comentarios");
      vi.spyOn(servidorMock.clientes, "obtener").mockImplementation(() => {
        throw crearErrorApi("INTERNO", "Falla de prueba.");
      });
      renderizarConProveedores(<PantallaFichaCliente id="cliente-valeria-rojas" />);
      await waitFor(() => expect(comentarios).toHaveBeenCalled());
      expect(comentarios.mock.calls[0]?.[0]).toBe("cliente-valeria-rojas");
    });

    it("un cliente inexistente muestra «no encontramos» y el botón para volver", async () => {
      renderizarConProveedores(<PantallaFichaCliente id="no-existe" />);
      expect(await screen.findByText(textos.ficha.noEncontrado.titulo)).toBeInTheDocument();
      expect(screen.getByRole("link", { name: textos.ficha.volver })).toHaveAttribute(
        "href",
        "/clientes",
      );
    });

    it("sin permiso muestra el estado de error", async () => {
      ingresarComo("cocinero@ambrosia.com");
      renderizarConProveedores(<PantallaFichaCliente id="cliente-carlos-ramirez" />);
      expect(await screen.findByText(textos.ficha.errorCarga.titulo)).toBeInTheDocument();
    });

    it.each([375, 768, 1280, 1536])("se muestra completa a %i px", async (ancho) => {
      simularAncho(ancho);
      renderizarConProveedores(<PantallaFichaCliente id="cliente-diego-paredes" />);
      expect(await screen.findByRole("heading", { name: "Diego Paredes" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: textos.ficha.comentarios })).toBeInTheDocument();
    });
  });
});
