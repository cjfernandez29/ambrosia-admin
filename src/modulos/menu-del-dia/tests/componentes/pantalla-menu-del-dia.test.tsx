import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { PantallaMenuDelDia } from "../../componentes/pantalla-menu-del-dia";
import { textosMenuDelDia as textos } from "../../componentes/menu-del-dia.textos";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("PantallaMenuDelDia", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    useAvisos.setState({ actual: null });
    ingresarComo("administrador@ambrosia.com");
  });
  afterEach(() => restaurarAncho());

  it("muestra las cuatro secciones con sus platos", async () => {
    renderizarConProveedores(<PantallaMenuDelDia />);
    expect(await screen.findByRole("heading", { name: "Menús - Almuerzos" })).toBeInTheDocument();
    for (const nombre of ["Carbohidratos", "Ensaladas", "Bebidas naturales · con stevia"]) {
      expect(screen.getByRole("heading", { name: nombre })).toBeInTheDocument();
    }
    expect(screen.getByText("Seco de pollo")).toBeInTheDocument();
    expect(screen.getAllByText(/Agotado/)).toHaveLength(1);
  });

  it("desactivar un plato muestra el aviso y lo marca agotado", async () => {
    const { usuario } = renderizarConProveedores(<PantallaMenuDelDia />);
    const interruptor = await screen.findByRole("switch", { name: /Desactivar Seco de pollo/ });
    await usuario.click(interruptor);
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.avisos.desactivado("Seco de pollo")),
    );
    expect(
      await screen.findByRole("switch", { name: /Activar Seco de pollo/ }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Agotado/)).toHaveLength(2);
  });

  it("quitar pide confirmación y no quita si se cancela", async () => {
    const { usuario } = renderizarConProveedores(<PantallaMenuDelDia />);
    await usuario.click(await screen.findByRole("button", { name: textos.quitar("Arroz blanco") }));
    const confirmacion = await screen.findByRole("dialog", {
      name: textos.quitarConfirmacion.titulo,
    });
    await usuario.click(
      within(confirmacion).getByRole("button", { name: textos.quitarConfirmacion.cancelar }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByText("Arroz blanco")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: textos.quitar("Arroz blanco") }));
    const otra = await screen.findByRole("dialog", { name: textos.quitarConfirmacion.titulo });
    await usuario.click(
      within(otra).getByRole("button", { name: textos.quitarConfirmacion.confirmar }),
    );
    await waitFor(() => expect(screen.queryByText("Arroz blanco")).not.toBeInTheDocument());
    expect(useAvisos.getState().actual?.texto).toBe(textos.avisos.quitado("Arroz blanco"));
  });

  it("agrega un plato del catálogo desde el buscador de su categoría", async () => {
    const { usuario } = renderizarConProveedores(<PantallaMenuDelDia />);
    await screen.findByText("Seco de pollo");
    await usuario.click(screen.getAllByRole("button", { name: textos.agregar })[0]!);
    const ventana = await screen.findByRole("dialog", {
      name: textos.agregarVentana.titulo("Menús - Almuerzos"),
    });
    expect(await within(ventana).findByText("Crema de zapallo")).toBeInTheDocument();
    expect(within(ventana).queryByText("Arroz blanco")).not.toBeInTheDocument();
    expect(within(ventana).getAllByText(textos.agregarVentana.yaEsta)).toHaveLength(4);
    await usuario.type(
      within(ventana).getByRole("searchbox", { name: textos.agregarVentana.buscador }),
      "crema",
    );
    await usuario.click(await within(ventana).findByRole("button", { name: textos.agregar }));
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.avisos.agregado("Crema de zapallo")),
    );
    expect(await within(ventana).findByText(textos.agregarVentana.yaEsta)).toBeInTheDocument();
  });

  it("el ojo abre el detalle de solo lectura del plato", async () => {
    const { usuario } = renderizarConProveedores(<PantallaMenuDelDia />);
    await usuario.click(
      await screen.findByRole("button", { name: textos.verDetalle("Lomo saltado") }),
    );
    expect(
      await screen.findByRole("dialog", { name: /Detalle · Lomo saltado/ }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Lomo de res")).toBeInTheDocument();
  });

  it("una sección vacía muestra el texto del diseño", async () => {
    for (const id of ["plato-ensalada-cesar-de-pollo", "plato-ensalada-fresca"]) {
      servidorMock.menuDelDia.quitarPlato("ensaladas", id);
    }
    renderizarConProveedores(<PantallaMenuDelDia />);
    expect(await screen.findByText(textos.seccionVacia)).toBeInTheDocument();
  });

  it("si el rol no tiene permiso muestra el estado de error", async () => {
    ingresarComo("cocinero@ambrosia.com");
    renderizarConProveedores(<PantallaMenuDelDia />);
    expect(await screen.findByText(textos.errorCarga.titulo)).toBeInTheDocument();
  });

  it.each([375, 768, 1280, 1536])("se muestra completa a %i px", async (ancho) => {
    simularAncho(ancho);
    renderizarConProveedores(<PantallaMenuDelDia />);
    expect(await screen.findByText("Seco de pollo")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: textos.agregar })).toHaveLength(4);
  });
});
