import { screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crearErrorApi } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { escribirDb } from "@/mock-server/db";
import { fijarAhora } from "@/mock-server/utils";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { textosAutenticacion } from "../../componentes/autenticacion.textos";
import { PantallaIngreso } from "../../componentes/pantalla-ingreso";
import { useSesionStore } from "../../infraestructura/stores/sesion.store";
import { navegacion, reiniciarNavegacion } from "./navegacion-falsa";

vi.mock("next/navigation", async () =>
  (await import("./navegacion-falsa")).moduloNavegacionFalso(),
);

const textos = textosAutenticacion.formulario;

function campoCorreo() {
  return screen.getByLabelText(textos.correo);
}

function campoContrasena() {
  return screen.getByLabelText(textos.contrasena, { selector: "input" });
}

function botonEntrar() {
  return screen.getByRole("button", { name: textos.entrar });
}

function alerta() {
  return screen.getByRole("alert");
}

async function ingresar(
  usuario: ReturnType<typeof renderizarConProveedores>["usuario"],
  correo: string,
  contrasena: string,
) {
  await usuario.clear(campoCorreo());
  await usuario.type(campoCorreo(), correo);
  await usuario.clear(campoContrasena());
  await usuario.type(campoContrasena(), contrasena);
  await usuario.click(botonEntrar());
}

describe("PantallaIngreso", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    reiniciarNavegacion("/ingresar");
    useSesionStore.setState({ sesion: null, hidratada: true, cerradaPorUsuario: false });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    fijarAhora(null);
  });

  it("muestra el título, los campos, la frase del equipo y nada de roles ni demo", () => {
    const { container } = renderizarConProveedores(<PantallaIngreso />);
    expect(screen.getByRole("heading", { level: 1, name: textos.titulo })).toBeInTheDocument();
    expect(campoCorreo()).toHaveAttribute("autocomplete", "username");
    expect(campoContrasena()).toHaveAttribute("type", "password");
    expect(screen.getByText(textosAutenticacion.bienvenida.pie)).toBeInTheDocument();
    const texto = container.textContent ?? "";
    expect(texto).not.toMatch(/demo|olvidaste|entrar como|@ambrosia\.com|12345/i);
    expect(screen.queryByRole("button", { name: /cocinero|repartidor|administrador/i })).toBeNull();
  });

  it.each([
    ["administrador@ambrosia.com", "/dashboard"],
    ["cocinero@ambrosia.com", "/cocina"],
    ["repartidor2@ambrosia.com", "/mis-entregas"],
  ])("%s / 12345 entra a %s", async (correo, destino) => {
    const { usuario } = renderizarConProveedores(<PantallaIngreso />);
    await ingresar(usuario, correo, "12345");
    await waitFor(() => expect(navegacion.replace).toHaveBeenCalledWith(destino));
    expect(useSesionStore.getState().sesion?.usuario.correo).toBe(correo);
    expect(campoContrasena()).toHaveValue("");
    expect(localStorage.getItem("ambrosia-admin:sesion:v1")).not.toContain("12345");
  });

  it("vuelve al destino pedido si el rol puede verlo", async () => {
    reiniciarNavegacion("/ingresar", "?volver=%2Fpedidos%3Festado%3Den_cocina");
    const { usuario } = renderizarConProveedores(<PantallaIngreso />);
    await ingresar(usuario, "administrador@ambrosia.com", "12345");
    await waitFor(() =>
      expect(navegacion.replace).toHaveBeenCalledWith("/pedidos?estado=en_cocina"),
    );
  });

  it("ignora un destino externo o prohibido para el rol", async () => {
    reiniciarNavegacion("/ingresar", "?volver=%2Fusuarios");
    const { usuario } = renderizarConProveedores(<PantallaIngreso />);
    await ingresar(usuario, "cocinero@ambrosia.com", "12345");
    await waitFor(() => expect(navegacion.replace).toHaveBeenCalledWith("/cocina"));
    expect(navegacion.replace).toHaveBeenCalledTimes(1);
  });

  it("valida los campos antes de enviar", async () => {
    const espia = vi.spyOn(servidorMock.sesion, "iniciar");
    const { usuario } = renderizarConProveedores(<PantallaIngreso />);
    await usuario.click(botonEntrar());
    expect(await screen.findByText(textos.errores.correoObligatorio)).toBeInTheDocument();
    expect(screen.getByText(textos.errores.contrasenaObligatoria)).toBeInTheDocument();
    expect(campoCorreo()).toHaveAttribute("aria-invalid", "true");
    await usuario.type(campoCorreo(), "cocinero");
    await usuario.click(botonEntrar());
    expect(await screen.findByText(textos.errores.correoInvalido)).toBeInTheDocument();
    expect(espia).not.toHaveBeenCalled();
  });

  it("con datos incorrectos muestra el error genérico y limpia la contraseña", async () => {
    const { usuario } = renderizarConProveedores(<PantallaIngreso />);
    await ingresar(usuario, "cocinero@ambrosia.com", "mala");
    await waitFor(() => expect(alerta()).toHaveTextContent(textos.rechazo.credenciales));
    expect(campoContrasena()).toHaveValue("");
    expect(campoContrasena()).toHaveFocus();
    await ingresar(usuario, "nadie@ambrosia.com", "12345");
    await waitFor(() => expect(alerta()).toHaveTextContent(textos.rechazo.credenciales));
    expect(navegacion.replace).not.toHaveBeenCalled();
  });

  it("al 5.º fallo muestra el bloqueo con la hora de Lima", async () => {
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    for (let i = 0; i < 4; i += 1) {
      expect(() =>
        servidorMock.sesion.iniciar({ correo: "cocinero@ambrosia.com", contrasena: "mala" }),
      ).toThrow();
    }
    const { usuario } = renderizarConProveedores(<PantallaIngreso />);
    await ingresar(usuario, "cocinero@ambrosia.com", "otra");
    await waitFor(() =>
      expect(alerta()).toHaveTextContent(textos.rechazo.bloqueado("10:15 a. m.")),
    );
    expect(campoContrasena()).toHaveValue("");
  });

  it("un usuario desactivado ve su aviso", async () => {
    escribirDb((db) => ({
      ...db,
      usuariosEquipo: db.usuariosEquipo.map((u) =>
        u.correo === "repartidor3@ambrosia.com" ? { ...u, activo: false } : u,
      ),
    }));
    const { usuario } = renderizarConProveedores(<PantallaIngreso />);
    await ingresar(usuario, "repartidor3@ambrosia.com", "12345");
    await waitFor(() => expect(alerta()).toHaveTextContent(textos.rechazo.inactivo));
  });

  it("si el servidor falla muestra el error general", async () => {
    vi.spyOn(servidorMock.sesion, "iniciar").mockImplementationOnce(() => {
      throw crearErrorApi("INTERNO", "caído");
    });
    const { usuario } = renderizarConProveedores(<PantallaIngreso />);
    await ingresar(usuario, "administrador@ambrosia.com", "12345");
    await waitFor(() => expect(alerta()).toHaveTextContent(textos.rechazo.general));
  });

  it("el botón del ojo muestra y oculta la contraseña", async () => {
    const { usuario } = renderizarConProveedores(<PantallaIngreso />);
    await usuario.click(screen.getByRole("button", { name: textos.mostrarContrasena }));
    expect(campoContrasena()).toHaveAttribute("type", "text");
    await usuario.click(screen.getByRole("button", { name: textos.ocultarContrasena }));
    expect(campoContrasena()).toHaveAttribute("type", "password");
  });
});
