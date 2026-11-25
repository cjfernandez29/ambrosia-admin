import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { fijarAhora } from "@/mock-server/utils";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { PantallaProduccion } from "../../componentes/pantalla-produccion";
import { textosProduccion as textos } from "../../componentes/produccion.textos";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("PantallaProduccion", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("cocinero@ambrosia.com");
    simularAncho(1536);
  });
  afterEach(() => {
    restaurarAncho();
    fijarAhora(null);
  });

  it("muestra los indicadores y la tabla con gramos por comida", async () => {
    renderizarConProveedores(<PantallaProduccion />);
    const aPreparar = await screen.findByRole("region", { name: textos.indicadores.aPreparar });
    expect(within(aPreparar).getByText("10")).toBeInTheDocument();
    const preparadas = screen.getByRole("region", { name: textos.indicadores.preparadas });
    expect(within(preparadas).getByText("6")).toBeInTheDocument();
    expect(
      within(preparadas).getByText(textos.indicadores.detallePreparadas(60)),
    ).toBeInTheDocument();
    const tabla = screen.getByRole("table", { name: textos.tabla.titulo });
    for (const columna of Object.values(textos.tabla.columnas)) {
      expect(within(tabla).getByRole("columnheader", { name: columna })).toBeInTheDocument();
    }
    expect(within(tabla).getByText("Seco de pollo")).toBeInTheDocument();
    expect(within(tabla).getByText("740 g")).toBeInTheDocument();
    expect(within(tabla).queryByText(/por preparar/)).not.toBeInTheDocument();
  });

  it("filtra por tipo de comida y muestra las bebidas en ml", async () => {
    const { usuario } = renderizarConProveedores(<PantallaProduccion />);
    await screen.findByRole("region", { name: textos.indicadores.aPreparar });
    const filtro = screen.getByRole("group", { name: textos.filtro.etiqueta });
    for (const etiqueta of [textos.filtro.todos, ...Object.values(textos.filtro.tipos)]) {
      expect(within(filtro).getByRole("button", { name: etiqueta })).toBeInTheDocument();
    }
    await usuario.click(within(filtro).getByRole("button", { name: textos.filtro.tipos.bebida }));
    await waitFor(() => expect(screen.queryByText("Seco de pollo")).not.toBeInTheDocument());
    const tabla = screen.getByRole("table", { name: textos.tabla.titulo });
    expect(within(tabla).getAllByText(/ ml$/).length).toBeGreaterThan(0);
    expect(within(tabla).queryByText(/ g$/)).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: textos.indicadores.aPreparar })).getByText("10"),
    ).toBeInTheDocument();
  });

  it("al marcar un pedido como listo suben las porciones preparadas", async () => {
    servidorMock.cocina.listo("pedido-am-0417");
    renderizarConProveedores(<PantallaProduccion />);
    const preparadas = await screen.findByRole("region", { name: textos.indicadores.preparadas });
    expect(within(preparadas).getByText("7")).toBeInTheDocument();
  });

  it("en celular solo muestra comida y total", async () => {
    simularAncho(375);
    renderizarConProveedores(<PantallaProduccion />);
    await screen.findByRole("table", { name: textos.tabla.titulo });
    expect(screen.getAllByRole("columnheader")).toHaveLength(2);
  });

  it("sin pedidos pagados el día de hoy muestra el texto vacío", async () => {
    fijarAhora(new Date("2026-12-05T15:00:00.000Z"));
    ingresarComo("cocinero@ambrosia.com");
    renderizarConProveedores(<PantallaProduccion />);
    expect(await screen.findByText(textos.vacio)).toBeInTheDocument();
  });

  it("sin permiso muestra el estado de error", async () => {
    ingresarComo("repartidor1@ambrosia.com");
    renderizarConProveedores(<PantallaProduccion />);
    expect(await screen.findByText(textos.errorCarga.titulo)).toBeInTheDocument();
  });

  it.each([375, 768, 1280, 1536])("se muestra completa a %i px", async (ancho) => {
    simularAncho(ancho);
    renderizarConProveedores(<PantallaProduccion />);
    expect(
      await screen.findByRole("region", { name: textos.indicadores.aPreparar }),
    ).toBeInTheDocument();
  });
});
