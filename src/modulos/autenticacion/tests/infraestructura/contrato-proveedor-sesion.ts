import { describe, expect, it } from "vitest";
import type { ProveedorSesion } from "../../dominio/proveedor-sesion";
import { esquemaSesion } from "../../dominio/sesion";

const CREDENCIALES = { correo: "administrador@ambrosia.com", contrasena: "12345" };

export function probarContratoProveedorSesion(
  nombre: string,
  crear: () => ProveedorSesion,
  preparar: () => void,
) {
  describe(`contrato ProveedorSesion · ${nombre}`, () => {
    it("sin sesión, obtenerSesion devuelve null", async () => {
      preparar();
      expect(await crear().obtenerSesion()).toBeNull();
    });

    it("iniciarSesion devuelve una Sesion válida que luego se obtiene", async () => {
      preparar();
      const proveedor = crear();
      const sesion = await proveedor.iniciarSesion(CREDENCIALES);
      expect(esquemaSesion.safeParse(sesion).success).toBe(true);
      expect(sesion.usuario.rol).toBe("administrador");
      expect(await proveedor.obtenerSesion()).toEqual(sesion);
    });

    it("cerrarSesion deja al usuario sin sesión", async () => {
      preparar();
      const proveedor = crear();
      await proveedor.iniciarSesion(CREDENCIALES);
      await proveedor.cerrarSesion();
      expect(await proveedor.obtenerSesion()).toBeNull();
    });
  });
}
