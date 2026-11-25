import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { PantallaConfiguracion } from "../../componentes/pantalla-configuracion";
import { textosConfiguracion as textos } from "../../componentes/configuracion.textos";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("PantallaConfiguracion", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    useAvisos.setState({ actual: null });
    ingresarComo("administrador@ambrosia.com");
  });
  afterEach(() => restaurarAncho());

  it("muestra el esqueleto y luego los cinco bloques", async () => {
    renderizarConProveedores(<PantallaConfiguracion />);
    expect(screen.getByLabelText(textos.cargando)).toBeInTheDocument();
    for (const titulo of [
      textos.pedidos.titulo,
      textos.franjas.titulo,
      textos.zonas.titulo,
      textos.puntosRecojo.titulo,
      textos.metodosPago.titulo,
    ]) {
      expect(await screen.findByRole("heading", { name: titulo })).toBeInTheDocument();
    }
    expect(screen.getByText(textos.metodosPago.texto)).toBeInTheDocument();
  });

  it("guarda una franja desactivada y muestra el aviso", async () => {
    const { usuario } = renderizarConProveedores(<PantallaConfiguracion />);
    const grupo = await screen.findByRole("group", { name: textos.franjas.titulo });
    await usuario.click(within(grupo).getByRole("switch", { name: /12:00 – 12:30/ }));
    await usuario.click(within(grupo).getByRole("button", { name: textos.guardar }));
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.franjas.avisoGuardado),
    );
    expect(servidorMock.configuracion.obtener().franjas[0]?.activa).toBe(false);
  });

  it("no deja desactivar todas las franjas", async () => {
    const { usuario } = renderizarConProveedores(<PantallaConfiguracion />);
    const grupo = await screen.findByRole("group", { name: textos.franjas.titulo });
    for (const interruptor of within(grupo).getAllByRole("switch", { checked: true })) {
      await usuario.click(interruptor);
    }
    await usuario.click(within(grupo).getByRole("button", { name: textos.guardar }));
    expect(await within(grupo).findByRole("alert")).toHaveTextContent(
      /al menos una franja activa/i,
    );
  });

  it("guarda el costo de una zona y avisa si no es un número", async () => {
    const { usuario } = renderizarConProveedores(<PantallaConfiguracion />);
    const grupo = await screen.findByRole("group", { name: textos.zonas.titulo });
    const campo = within(grupo).getByLabelText(textos.zonas.costoDe("Chiclayo (cercado)"));
    await usuario.clear(campo);
    await usuario.type(campo, "abc");
    await usuario.click(within(grupo).getByRole("button", { name: textos.guardar }));
    expect(await within(grupo).findAllByText(textos.zonas.costoInvalido)).not.toHaveLength(0);

    await usuario.clear(campo);
    await usuario.type(campo, "7.50");
    await usuario.click(within(grupo).getByRole("button", { name: textos.guardar }));
    await waitFor(() =>
      expect(servidorMock.configuracion.obtener().zonas[0]?.costoCentimos).toBe(750),
    );
  });

  it("agrega una franja nueva y quita otra", async () => {
    const { usuario } = renderizarConProveedores(<PantallaConfiguracion />);
    const grupo = await screen.findByRole("group", { name: textos.franjas.titulo });
    await usuario.click(within(grupo).getByRole("button", { name: textos.franjas.agregar }));
    expect(within(grupo).getByLabelText(textos.franjas.inicioDeNueva(1))).toHaveValue("14:30");
    expect(within(grupo).getByLabelText(textos.franjas.finDeNueva(1))).toHaveValue("15:00");
    await usuario.click(
      within(grupo).getByRole("button", { name: textos.franjas.quitar("2:00 – 2:30") }),
    );
    await usuario.click(within(grupo).getByRole("button", { name: textos.guardar }));
    await waitFor(() =>
      expect(servidorMock.configuracion.obtener().franjas.map(({ inicio }) => inicio)).toEqual([
        "12:00",
        "12:30",
        "13:00",
        "13:30",
        "14:30",
      ]),
    );
  });

  it("marca el error en la fila de la franja nueva", async () => {
    const { usuario } = renderizarConProveedores(<PantallaConfiguracion />);
    const grupo = await screen.findByRole("group", { name: textos.franjas.titulo });
    await usuario.click(within(grupo).getByRole("button", { name: textos.franjas.agregar }));
    const fin = within(grupo).getByLabelText(textos.franjas.finDeNueva(1));
    await usuario.clear(fin);
    await usuario.type(fin, "14:00");
    await usuario.click(within(grupo).getByRole("button", { name: textos.guardar }));
    expect(await within(grupo).findAllByText(/terminar después de empezar/i)).not.toHaveLength(0);
  });

  it("agrega una zona con su costo y quita otra", async () => {
    const { usuario } = renderizarConProveedores(<PantallaConfiguracion />);
    const grupo = await screen.findByRole("group", { name: textos.zonas.titulo });
    await usuario.click(within(grupo).getByRole("button", { name: textos.zonas.agregar }));
    await usuario.type(within(grupo).getByLabelText(textos.zonas.nombreDeNueva(1)), "Lambayeque");
    await usuario.type(within(grupo).getByLabelText(textos.zonas.costoDe("Lambayeque")), "9");
    await usuario.click(
      within(grupo).getByRole("button", { name: textos.zonas.quitar("La Victoria") }),
    );
    await usuario.click(within(grupo).getByRole("button", { name: textos.guardar }));
    await waitFor(() =>
      expect(servidorMock.configuracion.obtener().zonas.map(({ nombre }) => nombre)).toEqual([
        "Chiclayo (cercado)",
        "José Leonardo Ortiz",
        "Lambayeque",
      ]),
    );
    expect(servidorMock.configuracion.obtener().zonas[2]?.costoCentimos).toBe(900);
  });

  it("edita, agrega y quita puntos de recojo", async () => {
    const { usuario } = renderizarConProveedores(<PantallaConfiguracion />);
    const grupo = await screen.findByRole("group", { name: textos.puntosRecojo.titulo });
    const direccion = within(grupo).getByLabelText(textos.puntosRecojo.direccionDe(1));
    await usuario.clear(direccion);
    await usuario.type(direccion, "Av. Balta 123");
    await usuario.click(within(grupo).getByRole("button", { name: textos.puntosRecojo.quitar(3) }));
    await usuario.click(within(grupo).getByRole("button", { name: textos.puntosRecojo.quitar(2) }));
    await usuario.click(within(grupo).getByRole("button", { name: textos.puntosRecojo.agregar }));
    await usuario.type(within(grupo).getByLabelText(textos.puntosRecojo.nombreDe(2)), "Mercado");
    await usuario.type(
      within(grupo).getByLabelText(textos.puntosRecojo.direccionDe(2)),
      "Calle Arica 200",
    );
    await usuario.click(within(grupo).getByRole("button", { name: textos.guardar }));
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.puntosRecojo.avisoGuardado),
    );
    expect(servidorMock.configuracion.obtener().puntosRecojo).toMatchObject([
      { nombre: "Local Ambrosía · Centro", direccion: "Av. Balta 123", estado: "activo" },
      { nombre: "Mercado", direccion: "Calle Arica 200", estado: "activo" },
    ]);
  });

  it("no deja quitar el único punto de recojo", async () => {
    const { usuario } = renderizarConProveedores(<PantallaConfiguracion />);
    const grupo = await screen.findByRole("group", { name: textos.puntosRecojo.titulo });
    await usuario.click(within(grupo).getByRole("button", { name: textos.puntosRecojo.quitar(3) }));
    await usuario.click(within(grupo).getByRole("button", { name: textos.puntosRecojo.quitar(2) }));
    expect(
      within(grupo).getByRole("button", { name: textos.puntosRecojo.quitar(1) }),
    ).toBeDisabled();
  });

  it("agrega un método de pago y quita otro", async () => {
    const { usuario } = renderizarConProveedores(<PantallaConfiguracion />);
    const grupo = await screen.findByRole("group", { name: textos.metodosPago.titulo });
    await usuario.click(within(grupo).getByRole("button", { name: textos.metodosPago.agregar }));
    await usuario.type(within(grupo).getByLabelText(textos.metodosPago.nombreDeNuevo(1)), "Tunki");
    await usuario.type(
      within(grupo).getByLabelText(textos.metodosPago.notaDeNuevo(1)),
      "Pago con captura.",
    );
    await usuario.click(
      within(grupo).getByRole("button", { name: textos.metodosPago.quitar("Plin") }),
    );
    await usuario.click(within(grupo).getByRole("button", { name: textos.guardar }));
    await waitFor(() =>
      expect(servidorMock.configuracion.obtener().metodosPago.map(({ nombre }) => nombre)).toEqual([
        "Yape",
        "Transferencia",
        "Tunki",
      ]),
    );
  });

  it("ya no muestra el bloque de datos de demostración", async () => {
    renderizarConProveedores(<PantallaConfiguracion />);
    await screen.findByRole("heading", { name: textos.metodosPago.titulo });
    expect(screen.queryByRole("heading", { name: /datos de demostración/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /reiniciar datos/i })).toBeNull();
  });

  it("valida que la hora de fin sea posterior a la de inicio", async () => {
    const { usuario } = renderizarConProveedores(<PantallaConfiguracion />);
    const grupo = await screen.findByRole("group", { name: textos.pedidos.titulo });
    const fin = within(grupo).getByLabelText(textos.pedidos.horaFin);
    await usuario.clear(fin);
    await usuario.type(fin, "07:00");
    await usuario.click(within(grupo).getByRole("button", { name: textos.guardar }));
    expect(await within(grupo).findByText(/posterior a la de inicio/i)).toBeInTheDocument();
  });

  it("si el rol no tiene permiso muestra el estado de error y puede reintentar", async () => {
    ingresarComo("cocinero@ambrosia.com");
    renderizarConProveedores(<PantallaConfiguracion />);
    expect(await screen.findByText(textos.errorCarga.titulo)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /reintentar/i })).toBeInTheDocument();
  });

  it.each([375, 768, 1280, 1536])("se muestra completa a %i px", async (ancho) => {
    simularAncho(ancho);
    renderizarConProveedores(<PantallaConfiguracion />);
    expect(await screen.findByRole("heading", { name: textos.zonas.titulo })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: textos.guardar })).toHaveLength(5);
  });
});
