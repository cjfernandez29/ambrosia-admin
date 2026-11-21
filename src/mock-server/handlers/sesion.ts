import { crearErrorApi, esquemaIniciarSesionDto, type SesionDto } from "@/api";
import { calcularIniciales } from "@/shared/utils/initials";
import { escribirDb, leerDb, type SesionDb, type UsuarioEquipoDb } from "../db";
import { contrasenaCorrecta } from "../reglas/credenciales";
import { bloqueoVigente, registrarFallo } from "../reglas/intentos-ingreso";
import { exigirSesion } from "../reglas/permisos";
import { ahora, validarEntrada } from "../utils";

export const DURACION_SESION_MS = 12 * 60 * 60 * 1000;

const MENSAJE_CREDENCIALES = "Correo o contraseña incorrectos.";

function aSesionDto(usuario: UsuarioEquipoDb, sesion: SesionDb): SesionDto {
  return {
    usuario: {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
      iniciales: calcularIniciales(usuario.nombre),
    },
    expiraEn: sesion.expiraEn,
  };
}

function errorBloqueo(hasta: Date) {
  return crearErrorApi(
    "DEMASIADOS_INTENTOS",
    "Demasiados intentos fallidos. Vuelve a intentarlo más tarde.",
    { reintentarEn: hasta.toISOString() },
  );
}

export const handlerSesion = {
  iniciar(entrada: unknown): SesionDto {
    const { correo, contrasena } = validarEntrada(esquemaIniciarSesionDto, entrada);
    const momento = ahora();
    const db = leerDb();
    const bloqueo = bloqueoVigente(db.intentosIngreso[correo], momento);
    if (bloqueo) throw errorBloqueo(bloqueo);

    const usuario = db.usuariosEquipo.find((candidato) => candidato.correo === correo);
    if (!usuario || !contrasenaCorrecta(usuario.id, contrasena)) {
      const intento = registrarFallo(db.intentosIngreso[correo], momento);
      escribirDb((actual) => ({
        ...actual,
        intentosIngreso: { ...actual.intentosIngreso, [correo]: intento },
      }));
      const nuevoBloqueo = bloqueoVigente(intento, momento);
      if (nuevoBloqueo) throw errorBloqueo(nuevoBloqueo);
      throw crearErrorApi("CREDENCIALES_INVALIDAS", MENSAJE_CREDENCIALES);
    }

    if (!usuario.activo) {
      throw crearErrorApi("USUARIO_INACTIVO", "Este usuario está desactivado.");
    }

    const sesion: SesionDb = {
      usuarioId: usuario.id,
      iniciadaEn: momento.toISOString(),
      expiraEn: new Date(momento.getTime() + DURACION_SESION_MS).toISOString(),
    };
    escribirDb((actual) => {
      const intentosIngreso = { ...actual.intentosIngreso };
      delete intentosIngreso[correo];
      return { ...actual, sesion, intentosIngreso };
    });
    return aSesionDto(usuario, sesion);
  },

  obtener(): SesionDto {
    const db = leerDb();
    const usuario = exigirSesion(db);
    return aSesionDto(usuario, db.sesion as SesionDb);
  },

  cerrar(): void {
    escribirDb((actual) => ({ ...actual, sesion: null }));
  },
};
