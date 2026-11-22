import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { PantallaPlatos } from "../../componentes/pantalla-platos";
import { textosPlatos as textos } from "../../componentes/platos.textos";
import { VentanaDetallePlato } from "../../componentes/ventana-detalle-plato";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("PantallaPlatos", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    useAvisos.setState({ actual: null });
    ingresarComo("administrador@ambrosia.com");
  });
  afterEach(() => restaurarAncho());

  it("muestra el catálogo paginado con sus columnas", async () => {
    simularAncho(1536);
    renderizarConProveedores(<PantallaPlatos />);
    expect(await screen.findByText("Seco de pollo")).toBeInTheDocument();
    for (const columna of Object.values(textos.tabla.columnas)) {
      expect(screen.getByRole("columnheader", { name: columna })).toBeInTheDocument();
    }
    expect(screen.getByText("PLA001")).toBeInTheDocument();
    expect(screen.getAllByText("S/ 17.90")).toHaveLength(2);
    expect(screen.queryByText("Maracuyá natural")).not.toBeInTheDocument();
  });

  it("filtra por categoría y por búsqueda", async () => {
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<PantallaPlatos />);
    await screen.findByText("Seco de pollo");
    await usuario.click(screen.getByRole("button", { name: textos.categorias.bebida }));
    expect(await screen.findByText("Chicha morada con stevia")).toBeInTheDocument();
    expect(screen.queryByText("Seco de pollo")).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: textos.categorias.todas }));
    await usuario.type(screen.getByRole("searchbox", { name: textos.buscador.etiqueta }), "zzz");
    expect(await screen.findByText(textos.tabla.vacio)).toBeInTheDocument();
  });

  it("en celular solo muestra nombre, precio y editar", async () => {
    simularAncho(375);
    renderizarConProveedores(<PantallaPlatos />);
    await screen.findByText("Seco de pollo");
    expect(
      screen.getByRole("columnheader", { name: textos.tabla.columnas.nombre }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: textos.tabla.columnas.precio }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("columnheader", { name: textos.tabla.columnas.codigo }),
    ).not.toBeInTheDocument();
  });

  it("crea un plato nuevo tras confirmar y lo deja en el catálogo", async () => {
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<PantallaPlatos />);
    await screen.findByText("Seco de pollo");
    await usuario.click(screen.getByRole("button", { name: textos.crear }));
    const ventana = await screen.findByRole("dialog", { name: textos.formulario.tituloCrear });
    await usuario.type(within(ventana).getByLabelText(textos.formulario.nombre), "Tallarín verde");
    await usuario.type(within(ventana).getByLabelText(textos.formulario.precio), "15.50");
    await usuario.type(within(ventana).getByLabelText(textos.formulario.componente), "Tallarín");
    await usuario.click(within(ventana).getByRole("button", { name: textos.formulario.guardar }));
    const confirmacion = await screen.findByRole("dialog", {
      name: textos.formulario.confirmar.tituloCrear,
    });
    await usuario.click(
      within(confirmacion).getByRole("button", { name: textos.formulario.confirmar.confirmar }),
    );
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.aviso.creado("Tallarín verde")),
    );
    expect(servidorMock.platos.listar({ q: "tallarin" }).total).toBe(1);
  });

  it("no guarda un plato sin nombre y muestra el error", async () => {
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<PantallaPlatos />);
    await screen.findByText("Seco de pollo");
    await usuario.click(screen.getByRole("button", { name: textos.crear }));
    const ventana = await screen.findByRole("dialog", { name: textos.formulario.tituloCrear });
    await usuario.click(within(ventana).getByRole("button", { name: textos.formulario.guardar }));
    expect(await within(ventana).findByText("Escribe el nombre del plato.")).toBeInTheDocument();
    expect(servidorMock.platos.listar({}).total).toBe(13);
  });

  it("al editar los gramos recalcula las kcal con la respuesta del servidor", async () => {
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<PantallaPlatos />);
    await screen.findByText("Seco de pollo");
    await usuario.click(screen.getByRole("button", { name: textos.editarPlato("Seco de pollo") }));
    const ventana = await screen.findByRole("dialog", { name: textos.formulario.tituloEditar });
    expect(await within(ventana).findByText(/Total · 360 kcal/)).toBeInTheDocument();
    const gramos = within(ventana).getAllByLabelText(textos.formulario.gramos)[0]!;
    await usuario.clear(gramos);
    await usuario.type(gramos, "240");
    expect(await within(ventana).findByText(/Total · 588 kcal/)).toBeInTheDocument();
    expect(within(ventana).getByText(/Cliente de 600 kcal/)).toBeInTheDocument();
  });

  it("si el rol no tiene permiso muestra el estado de error", async () => {
    ingresarComo("cocinero@ambrosia.com");
    renderizarConProveedores(<PantallaPlatos />);
    expect(await screen.findByText(textos.errorCarga.titulo)).toBeInTheDocument();
  });
});

describe("VentanaDetallePlato", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("administrador@ambrosia.com");
  });

  it("muestra el detalle de solo lectura de un plato", async () => {
    renderizarConProveedores(
      <VentanaDetallePlato platoId="plato-ensalada-cesar-de-pollo" alCerrar={() => {}} />,
    );
    expect(await screen.findByText("Aderezo césar")).toBeInTheDocument();
    expect(screen.getByText("Lácteos, Huevo, Gluten")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("no muestra nada si no hay plato elegido", () => {
    renderizarConProveedores(<VentanaDetallePlato platoId={null} alCerrar={() => {}} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("muestra el error si el plato no existe", async () => {
    renderizarConProveedores(<VentanaDetallePlato platoId="no-existe" alCerrar={() => {}} />);
    expect(await screen.findByText(textosPlatosDetalleError)).toBeInTheDocument();
  });
});

const textosPlatosDetalleError = textos.detalle.error;
