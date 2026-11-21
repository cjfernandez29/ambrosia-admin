import { describe, expect, it } from "vitest";
import { cerrarSesion } from "../../aplicacion/cerrar-sesion";
import { iniciarSesion } from "../../aplicacion/iniciar-sesion";
import { obtenerSesionActual } from "../../aplicacion/obtener-sesion-actual";
import { ErrorIngreso } from "../../dominio/error-ingreso";
import {
  EXPIRA_DE_PRUEBA,
  crearProveedorSesionFake,
  crearSesionDePrueba,
} from "../fakes/proveedor-sesion-fake";

describe("iniciarSesion", () => {
  it("normaliza las credenciales y devuelve la sesión del proveedor", async () => {
    const proveedor = crearProveedorSesionFake();
    const sesion = await iniciarSesion(proveedor, {
      correo: " Administrador@Ambrosia.com",
      contrasena: "12345",
    });
    expect(sesion.usuario.rol).toBe("administrador");
    expect(proveedor.credencialesRecibidas).toEqual([
      { correo: "administrador@ambrosia.com", contrasena: "12345" },
    ]);
  });

  it("con credenciales inválidas no llama al proveedor", async () => {
    const proveedor = crearProveedorSesionFake();
    await expect(iniciarSesion(proveedor, { correo: "x", contrasena: "" })).rejects.toBeInstanceOf(
      ErrorIngreso,
    );
    expect(proveedor.llamadas.iniciar).toBe(0);
  });

  it("propaga el error del proveedor", async () => {
    const proveedor = crearProveedorSesionFake();
    proveedor.fallarAlIniciar = new ErrorIngreso("inactivo");
    await expect(
      iniciarSesion(proveedor, { correo: "a@a.com", contrasena: "1" }),
    ).rejects.toMatchObject({ motivo: "inactivo" });
  });
});

describe("obtenerSesionActual", () => {
  it("devuelve la sesión vigente y descarta la vencida", async () => {
    const proveedor = crearProveedorSesionFake(crearSesionDePrueba());
    const antes = new Date(EXPIRA_DE_PRUEBA.getTime() - 1000);
    expect(await obtenerSesionActual(proveedor, antes)).toEqual(crearSesionDePrueba());
    expect(await obtenerSesionActual(proveedor, EXPIRA_DE_PRUEBA)).toBeNull();
  });

  it("devuelve null si no hay sesión", async () => {
    expect(await obtenerSesionActual(crearProveedorSesionFake())).toBeNull();
  });
});

describe("cerrarSesion", () => {
  it("pide al proveedor cerrar la sesión", async () => {
    const proveedor = crearProveedorSesionFake(crearSesionDePrueba());
    await cerrarSesion(proveedor);
    expect(proveedor.llamadas.cerrar).toBe(1);
    expect(proveedor.sesionGuardada).toBeNull();
  });
});
