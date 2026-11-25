import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as ModuloAutenticacion from "@/modulos/autenticacion";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { textosMiPerfil as textos } from "../../componentes/mi-perfil.textos";
import { PantallaMiPerfil } from "../../componentes/pantalla-mi-perfil";

vi.mock("@/modulos/autenticacion", async (original) => ({
  ...(await original<typeof ModuloAutenticacion>()),
  useSesion: () => ({
    usuario: {
      id: "usuario-cocinero",
      nombre: "Luis Mendoza",
      correo: "cocinero@ambrosia.com",
      rol: "cocinero",
      iniciales: "LM",
    },
    hidratada: true,
  }),
}));

function campo(etiqueta: string) {
  return screen.getByLabelText(etiqueta, { selector: "input" });
}

describe("PantallaMiPerfil", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    useAvisos.setState({ actual: null });
    servidorMock.sesion.iniciar({ correo: "cocinero@ambrosia.com", contrasena: "12345" });
  });

  it("muestra nombre, correo y rol de la sesión", () => {
    renderizarConProveedores(<PantallaMiPerfil />);
    expect(screen.getByRole("heading", { name: textos.titulo })).toBeInTheDocument();
    expect(screen.getByText("cocinero@ambrosia.com")).toBeInTheDocument();
    expect(screen.getByText("Cocinero")).toBeInTheDocument();
  });

  it("valida en el navegador el largo mínimo y que las contraseñas coincidan", async () => {
    const { usuario } = renderizarConProveedores(<PantallaMiPerfil />);
    await usuario.type(campo(textos.contrasena.actual), "12345");
    await usuario.type(campo(textos.contrasena.nueva), "corta");
    await usuario.type(campo(textos.contrasena.repetir), "otra");
    await usuario.click(screen.getByRole("button", { name: textos.contrasena.guardar }));
    expect(await screen.findByText("Usa al menos 12 caracteres.")).toBeInTheDocument();
    expect(screen.getByText(textos.contrasena.noCoinciden)).toBeInTheDocument();
  });

  it("muestra el error del servidor si la contraseña actual no es correcta", async () => {
    const { usuario } = renderizarConProveedores(<PantallaMiPerfil />);
    await usuario.type(campo(textos.contrasena.actual), "equivocada");
    await usuario.type(campo(textos.contrasena.nueva), "nueva-clave-12");
    await usuario.type(campo(textos.contrasena.repetir), "nueva-clave-12");
    await usuario.click(screen.getByRole("button", { name: textos.contrasena.guardar }));
    expect(await screen.findByText("La contraseña actual no es correcta.")).toBeInTheDocument();
  });

  it("cambia la contraseña, avisa y limpia el formulario", async () => {
    const { usuario } = renderizarConProveedores(<PantallaMiPerfil />);
    await usuario.type(campo(textos.contrasena.actual), "12345");
    await usuario.type(campo(textos.contrasena.nueva), "nueva-clave-12");
    await usuario.type(campo(textos.contrasena.repetir), "nueva-clave-12");
    await usuario.click(screen.getByRole("button", { name: textos.contrasena.guardar }));
    await waitFor(() => expect(useAvisos.getState().actual?.texto).toBe(textos.contrasena.aviso));
    expect(campo(textos.contrasena.actual)).toHaveValue("");
  });
});
