import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { PantallaUsuarios } from "../../componentes/pantalla-usuarios";
import { textosUsuarios as textos } from "../../componentes/usuarios.textos";

vi.mock("@/modulos/autenticacion", () => ({
  useSesion: () => ({
    usuario: {
      id: "usuario-administrador",
      nombre: "Ana Castillo",
      correo: "administrador@ambrosia.com",
      rol: "administrador",
      iniciales: "AC",
    },
    hidratada: true,
  }),
}));

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("PantallaUsuarios", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    useAvisos.setState({ actual: null });
    ingresarComo("administrador@ambrosia.com");
    simularAncho(1536);
  });
  afterEach(() => restaurarAncho());

  it("muestra la tabla con nombre, correo, rol y estado, y las tarjetas de roles", async () => {
    renderizarConProveedores(<PantallaUsuarios />);
    expect(await screen.findByText("Ana Castillo (tú)")).toBeInTheDocument();
    for (const columna of Object.values(textos.tabla.columnas)) {
      expect(screen.getByRole("columnheader", { name: columna })).toBeInTheDocument();
    }
    expect(screen.getByText("repartidor2@ambrosia.com")).toBeInTheDocument();
    const tarjetas = screen.getByRole("region", { name: textos.tarjetasRoles });
    for (const rol of ["administrador", "cocinero", "repartidor"] as const) {
      expect(within(tarjetas).getByText(textos.roles[rol].descripcion)).toBeInTheDocument();
    }
  });

  it("agrega un usuario con un solo rol y avisa", async () => {
    const { usuario } = renderizarConProveedores(<PantallaUsuarios />);
    await screen.findByText("Ana Castillo (tú)");
    await usuario.click(screen.getByRole("button", { name: textos.agregar }));
    const ventana = await screen.findByRole("dialog", { name: textos.formulario.tituloCrear });
    await usuario.type(within(ventana).getByLabelText(textos.formulario.nombre), "Marta Quispe");
    await usuario.type(
      within(ventana).getByLabelText(textos.formulario.correo),
      "marta@ambrosia.com",
    );
    await usuario.type(
      within(ventana).getByLabelText(textos.formulario.contrasena),
      "contrasena-segura-1",
    );
    await usuario.click(within(ventana).getByRole("radio", { name: textos.roles.cocinero.nombre }));
    await usuario.click(within(ventana).getByRole("button", { name: textos.formulario.guardar }));
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.avisos.creado("Marta Quispe")),
    );
    expect(await screen.findByText("marta@ambrosia.com")).toBeInTheDocument();
    expect(
      servidorMock.usuarios.listar({}).items.find((u) => u.correo === "marta@ambrosia.com"),
    ).toMatchObject({
      rol: "cocinero",
      activo: true,
    });
  });

  it("al crear exige la contraseña de 12 caracteres y no llama al servidor", async () => {
    const { usuario } = renderizarConProveedores(<PantallaUsuarios />);
    await screen.findByText("Ana Castillo (tú)");
    await usuario.click(screen.getByRole("button", { name: textos.agregar }));
    const ventana = await screen.findByRole("dialog", { name: textos.formulario.tituloCrear });
    await usuario.type(within(ventana).getByLabelText(textos.formulario.nombre), "Marta Quispe");
    await usuario.type(
      within(ventana).getByLabelText(textos.formulario.correo),
      "marta@ambrosia.com",
    );
    await usuario.type(within(ventana).getByLabelText(textos.formulario.contrasena), "corta");
    await usuario.click(within(ventana).getByRole("button", { name: textos.formulario.guardar }));
    expect(
      await within(ventana).findByText(textos.formulario.contrasenaRequerida),
    ).toBeInTheDocument();
    expect(servidorMock.usuarios.listar({}).total).toBe(5);
  });

  it("muestra el error del servidor si el correo ya existe", async () => {
    const { usuario } = renderizarConProveedores(<PantallaUsuarios />);
    await screen.findByText("Ana Castillo (tú)");
    await usuario.click(screen.getByRole("button", { name: textos.agregar }));
    const ventana = await screen.findByRole("dialog", { name: textos.formulario.tituloCrear });
    await usuario.type(within(ventana).getByLabelText(textos.formulario.nombre), "Otra Persona");
    await usuario.type(
      within(ventana).getByLabelText(textos.formulario.correo),
      "cocinero@ambrosia.com",
    );
    await usuario.type(
      within(ventana).getByLabelText(textos.formulario.contrasena),
      "contrasena-segura-1",
    );
    await usuario.click(within(ventana).getByRole("button", { name: textos.formulario.guardar }));
    expect(
      await within(ventana).findByText("Ya existe un usuario con ese correo."),
    ).toBeInTheDocument();
  });

  it("edita el rol de un usuario con la contraseña vacía", async () => {
    const { usuario } = renderizarConProveedores(<PantallaUsuarios />);
    await usuario.click(
      await screen.findByRole("button", { name: textos.tabla.editar("Luis Mendoza") }),
    );
    const ventana = await screen.findByRole("dialog", { name: textos.formulario.tituloEditar });
    expect(within(ventana).getByLabelText(textos.formulario.nombre)).toHaveValue("Luis Mendoza");
    await usuario.click(
      within(ventana).getByRole("radio", { name: textos.roles.repartidor.nombre }),
    );
    await usuario.click(within(ventana).getByRole("button", { name: textos.formulario.guardar }));
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.avisos.editado("Luis Mendoza")),
    );
    expect(servidorMock.usuarios.listar({ q: "cocinero@" }).items[0]).toMatchObject({
      rol: "repartidor",
    });
  });

  it("desactivar pide confirmación y activar es directo", async () => {
    const { usuario } = renderizarConProveedores(<PantallaUsuarios />);
    await usuario.click(
      await screen.findByRole("button", { name: textos.tabla.desactivar("Hugo Vega") }),
    );
    const confirmacion = await screen.findByRole("dialog", { name: textos.confirmacion.titulo });
    await usuario.click(
      within(confirmacion).getByRole("button", { name: textos.confirmacion.cancelar }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(servidorMock.usuarios.listar({ q: "repartidor3" }).items[0]?.activo).toBe(true);

    await usuario.click(screen.getByRole("button", { name: textos.tabla.desactivar("Hugo Vega") }));
    const otra = await screen.findByRole("dialog", { name: textos.confirmacion.titulo });
    await usuario.click(within(otra).getByRole("button", { name: textos.confirmacion.confirmar }));
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.avisos.desactivado("Hugo Vega")),
    );
    await usuario.click(
      await screen.findByRole("button", { name: textos.tabla.activar("Hugo Vega") }),
    );
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textos.avisos.activado("Hugo Vega")),
    );
  });

  it("no deja desactivar al usuario en sesión", async () => {
    renderizarConProveedores(<PantallaUsuarios />);
    expect(
      await screen.findByRole("button", { name: textos.tabla.desactivar("Ana Castillo") }),
    ).toBeDisabled();
  });

  it("busca por nombre o correo", async () => {
    const { usuario } = renderizarConProveedores(<PantallaUsuarios />);
    await screen.findByText("Ana Castillo (tú)");
    await usuario.type(screen.getByRole("searchbox", { name: textos.buscador.etiqueta }), "jorge");
    await waitFor(() => expect(screen.queryByText("Hugo Vega")).not.toBeInTheDocument());
    expect(screen.getByText("Jorge Ruiz")).toBeInTheDocument();
  });

  it("en celular solo muestra nombre y acciones", async () => {
    simularAncho(375);
    renderizarConProveedores(<PantallaUsuarios />);
    await screen.findByText("Ana Castillo (tú)");
    expect(screen.getAllByRole("columnheader")).toHaveLength(2);
  });

  it("sin permiso muestra el estado de error", async () => {
    ingresarComo("cocinero@ambrosia.com");
    renderizarConProveedores(<PantallaUsuarios />);
    expect(await screen.findByText(textos.errorCarga.titulo)).toBeInTheDocument();
  });

  it.each([375, 768, 1280, 1536])("se muestra completa a %i px", async (ancho) => {
    simularAncho(ancho);
    renderizarConProveedores(<PantallaUsuarios />);
    expect(await screen.findByText("Ana Castillo (tú)")).toBeInTheDocument();
  });
});
