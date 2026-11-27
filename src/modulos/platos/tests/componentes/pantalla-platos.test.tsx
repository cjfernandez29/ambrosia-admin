import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { PantallaPlatos } from "../../componentes/pantalla-platos";
import { textosPlatos as textos } from "../../componentes/platos.textos";
import { VentanaCrearCategoria } from "../../componentes/ventana-crear-categoria";
import { VentanaDetallePlato } from "../../componentes/ventana-detalle-plato";

const formulario = textos.formulario;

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

  it("muestra el catálogo por 100 g con sus columnas", async () => {
    simularAncho(1536);
    renderizarConProveedores(<PantallaPlatos />);
    expect(await screen.findByText("Seco de pollo")).toBeInTheDocument();
    for (const columna of Object.values(textos.tabla.columnas)) {
      expect(screen.getByRole("columnheader", { name: columna })).toBeInTheDocument();
    }
    expect(screen.getByText("PLA001")).toBeInTheDocument();
    expect(screen.getByText("S/ 6.90")).toBeInTheDocument();
    expect(screen.getAllByText("100 g")).toHaveLength(8);
    expect(screen.getByText("150 g")).toBeInTheDocument();
    expect(screen.getByText("300 g")).toBeInTheDocument();
    expect(screen.getByText("S/ 3.00")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: textos.editarPlato("Seco de pollo") }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: textos.eliminarPlato("Seco de pollo") }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Menú").length).toBeGreaterThan(0);
    expect(screen.queryByText("Maracuyá natural")).not.toBeInTheDocument();
  });

  it("elimina un plato con confirmación y avisa si está en el menú", async () => {
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<PantallaPlatos />);
    await screen.findByText("Seco de pollo");
    await usuario.click(
      screen.getByRole("button", { name: textos.eliminarPlato("Seco de pollo") }),
    );
    let confirmacion = await screen.findByRole("dialog", { name: textos.eliminar.titulo });
    await usuario.click(
      within(confirmacion).getByRole("button", { name: textos.eliminar.confirmar }),
    );
    await waitFor(() => expect(useAvisos.getState().actual?.texto).toBe(textos.eliminar.enMenu));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByText("Seco de pollo")).toBeInTheDocument();

    await usuario.click(
      screen.getByRole("button", { name: textos.eliminarPlato("Crema de zapallo") }),
    );
    confirmacion = await screen.findByRole("dialog", { name: textos.eliminar.titulo });
    await usuario.click(
      within(confirmacion).getByRole("button", { name: textos.eliminar.confirmar }),
    );
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.aviso.eliminado("Crema de zapallo")),
    );
    await waitFor(() => expect(screen.queryByText("Crema de zapallo")).not.toBeInTheDocument());
  });

  it("filtra por categoría y por búsqueda", async () => {
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<PantallaPlatos />);
    await screen.findByText("Seco de pollo");
    expect(await screen.findByRole("button", { name: "Bebidas" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /desayuno/i })).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Bebidas" }));
    expect(await screen.findByText("Chicha morada con stevia")).toBeInTheDocument();
    expect(screen.getAllByText("100 ml")).toHaveLength(3);
    expect(screen.queryByText("Seco de pollo")).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: textos.todas }));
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

  it("crea un plato como en el diseño: código, macros con kcal y precio por 100 g", async () => {
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<PantallaPlatos />);
    await screen.findByText("Seco de pollo");
    await usuario.click(screen.getByRole("button", { name: textos.crear }));
    const ventana = await screen.findByRole("dialog", { name: formulario.tituloCrear });
    const codigo = within(ventana).getByLabelText(formulario.codigo);
    await waitFor(() => expect(codigo).toHaveValue("PLA014"));
    expect(codigo).toHaveAttribute("readonly");
    expect(within(ventana).getByLabelText(formulario.porcion)).toHaveValue("100");
    expect(within(ventana).getByText(formulario.notaPrecioPorcion(100, "g"))).toBeInTheDocument();
    for (const etiqueta of [formulario.proteina, formulario.carbohidratos, formulario.grasa]) {
      expect(within(ventana).getByLabelText(formulario.kcalDe(etiqueta))).toHaveAttribute(
        "readonly",
      );
    }
    await usuario.type(within(ventana).getByLabelText(formulario.nombre), "Tallarín verde");
    const proteina = within(ventana).getByLabelText(formulario.gramosDe(formulario.proteina));
    await usuario.clear(proteina);
    await usuario.type(proteina, "10");
    const grasa = within(ventana).getByLabelText(formulario.gramosDe(formulario.grasa));
    await usuario.clear(grasa);
    await usuario.type(grasa, "5");
    expect(within(ventana).getByLabelText(formulario.kcalDe(formulario.proteina))).toHaveValue(
      "40",
    );
    expect(within(ventana).getByLabelText(formulario.kcalDe(formulario.grasa))).toHaveValue("45");
    expect(within(ventana).getByText(formulario.totalKcal(85))).toBeInTheDocument();
    expect(within(ventana).getByText(formulario.totalGramos(15))).toBeInTheDocument();
    await usuario.type(within(ventana).getByLabelText(formulario.precio), "5.50");
    await usuario.click(within(ventana).getByRole("button", { name: formulario.guardar }));
    const confirmacion = await screen.findByRole("dialog", {
      name: formulario.confirmar.tituloCrear,
    });
    await usuario.click(
      within(confirmacion).getByRole("button", { name: formulario.confirmar.confirmar }),
    );
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.aviso.creado("Tallarín verde")),
    );
    const creado = servidorMock.platos.listar({ q: "tallarin" }).items[0];
    expect(creado).toMatchObject({
      codigo: "PLA014",
      precioCentimos: 550,
      cantidadBase: 100,
      porcionFija: 100,
    });
    expect(creado?.totales.kcal).toBe(85);
  });

  it("al elegir Bebidas la nota del precio pasa a 100 ml", async () => {
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<PantallaPlatos />);
    await screen.findByText("Seco de pollo");
    await usuario.click(screen.getByRole("button", { name: textos.crear }));
    const ventana = await screen.findByRole("dialog", { name: formulario.tituloCrear });
    await usuario.click(within(ventana).getByRole("combobox", { name: formulario.categoria }));
    await usuario.click(await screen.findByRole("option", { name: "Bebidas" }));
    expect(within(ventana).getByText(formulario.notaPrecioPorcion(100, "ml"))).toBeInTheDocument();
  });

  it("no guarda sin nombre ni con macros que suman más de 100", async () => {
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<PantallaPlatos />);
    await screen.findByText("Seco de pollo");
    await usuario.click(screen.getByRole("button", { name: textos.crear }));
    const ventana = await screen.findByRole("dialog", { name: formulario.tituloCrear });
    const carbohidratos = within(ventana).getByLabelText(
      formulario.gramosDe(formulario.carbohidratos),
    );
    await usuario.clear(carbohidratos);
    await usuario.type(carbohidratos, "90");
    const grasa = within(ventana).getByLabelText(formulario.gramosDe(formulario.grasa));
    await usuario.clear(grasa);
    await usuario.type(grasa, "20");
    await usuario.click(within(ventana).getByRole("button", { name: formulario.guardar }));
    expect(await within(ventana).findByText("Escribe el nombre del plato.")).toBeInTheDocument();
    expect(
      within(ventana).getByText("La suma de macros no puede pasar de 100."),
    ).toBeInTheDocument();
    expect(servidorMock.platos.listar({}).total).toBe(13);
  });

  it("al editar carga los macros por 100 g y recalcula las kcal", async () => {
    simularAncho(1536);
    const { usuario } = renderizarConProveedores(<PantallaPlatos />);
    await screen.findByText("Seco de pollo");
    await usuario.click(screen.getByRole("button", { name: textos.editarPlato("Seco de pollo") }));
    const ventana = await screen.findByRole("dialog", { name: formulario.tituloEditar });
    expect(within(ventana).getByLabelText(formulario.codigo)).toHaveValue("PLA001");
    expect(within(ventana).getByLabelText(formulario.porcion)).toHaveValue("100");
    expect(within(ventana).getByText(formulario.totalKcal(138))).toBeInTheDocument();
    const proteina = within(ventana).getByLabelText(formulario.gramosDe(formulario.proteina));
    await usuario.clear(proteina);
    await usuario.type(proteina, "20");
    expect(within(ventana).getByText(formulario.totalKcal(156))).toBeInTheDocument();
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

  it("muestra los macros por 100 ml de una bebida, solo lectura", async () => {
    renderizarConProveedores(<VentanaDetallePlato platoId="plato-maracuya" alCerrar={() => {}} />);
    expect(await screen.findByText("S/ 1.60 / 100 ml")).toBeInTheDocument();
    expect(screen.getByText(`${textos.detalle.cantidad}: 100 ml`)).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: formulario.carbohidratos })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("no muestra nada si no hay plato elegido", () => {
    renderizarConProveedores(<VentanaDetallePlato platoId={null} alCerrar={() => {}} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("muestra el error si el plato no existe", async () => {
    renderizarConProveedores(<VentanaDetallePlato platoId="no-existe" alCerrar={() => {}} />);
    expect(await screen.findByText(textos.detalle.error)).toBeInTheDocument();
  });
});

describe("VentanaCrearCategoria", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    useAvisos.setState({ actual: null });
    ingresarComo("administrador@ambrosia.com");
  });

  it("crea una categoría con su unidad y avisa", async () => {
    const creadas: string[] = [];
    const { usuario } = renderizarConProveedores(
      <VentanaCrearCategoria
        abierta
        alCerrar={() => {}}
        alCrear={(categoria) => creadas.push(categoria.id)}
      />,
    );
    const ventana = await screen.findByRole("dialog", { name: textos.categoriaNueva.titulo });
    await usuario.type(within(ventana).getByLabelText(textos.categoriaNueva.nombre), "Desayunos");
    await usuario.click(within(ventana).getByRole("button", { name: textos.categoriaNueva.crear }));
    await waitFor(() => expect(creadas).toEqual(["desayunos"]));
    expect(useAvisos.getState().actual?.texto).toBe(textos.categoriaNueva.aviso("Desayunos"));
    expect(servidorMock.categoriasPlato.listar()).toHaveLength(5);
  });

  it("muestra el error si el nombre ya existe", async () => {
    const { usuario } = renderizarConProveedores(
      <VentanaCrearCategoria abierta alCerrar={() => {}} />,
    );
    const ventana = await screen.findByRole("dialog", { name: textos.categoriaNueva.titulo });
    await usuario.type(within(ventana).getByLabelText(textos.categoriaNueva.nombre), "Bebidas");
    await usuario.click(within(ventana).getByRole("button", { name: textos.categoriaNueva.crear }));
    expect(
      await within(ventana).findByText("Ya existe una categoría con ese nombre."),
    ).toBeInTheDocument();
    expect(servidorMock.categoriasPlato.listar()).toHaveLength(4);
  });
});
