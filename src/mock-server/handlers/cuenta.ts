import { crearErrorApi, esquemaCambiarContrasenaDto } from "@/api";
import { leerDb } from "../db";
import { contrasenaCorrecta, registrarContrasena } from "../reglas/credenciales";
import { exigirSesion } from "../reglas/permisos";
import { validarEntrada } from "../utils";

export const handlerCuenta = {
  cambiarContrasena(entrada: unknown): void {
    const usuario = exigirSesion(leerDb());
    const { contrasenaActual, contrasenaNueva } = validarEntrada(
      esquemaCambiarContrasenaDto,
      entrada,
    );
    if (!contrasenaCorrecta(usuario.id, contrasenaActual)) {
      throw crearErrorApi("VALIDACION", "Los datos enviados no son válidos.", {
        contrasenaActual: "La contraseña actual no es correcta.",
      });
    }
    registrarContrasena(usuario.id, contrasenaNueva);
  },
};
